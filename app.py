import os
import sqlite3
from flask import (
    Flask,
    jsonify,
    redirect,
    render_template,
    request,
    send_from_directory,
    session,
    url_for,
)
from werkzeug.security import check_password_hash, generate_password_hash

try:
    from flask_cors import CORS
except ImportError:  # pragma: no cover
    CORS = None

from backend.config import Config
from backend.seed_data import VALID_SEAT_IDS, get_seat_category_and_price
from backend.sns_service import SNSNotificationService
from backend.storage import AuthError, DuplicateSeatError, create_storage

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")

app = Flask(__name__, static_folder="static", template_folder="templates")
app.secret_key = Config.SECRET_KEY

if CORS is not None:
    CORS(
        app,
        supports_credentials=True,
        origins=[o.strip() for o in Config.CORS_ORIGINS.split(",") if o.strip()],
    )

storage = create_storage(Config)
sns_service = SNSNotificationService(Config.SNS_TOPIC_ARN, Config.AWS_REGION)


# =========================================================================
# MODERN REST API FOR MOVIE MAGIC 3D (React + R3F + AWS DynamoDB / SNS)
# =========================================================================

@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify(
        {
            "status": "ok",
            "app": "Movie Magic 3D",
            "storage_mode": storage.mode,
            "aws_region": Config.AWS_REGION,
            "sns_enabled": sns_service.enabled,
        }
    )


@app.route("/api/catalog", methods=["GET"])
def api_catalog():
    return jsonify(storage.get_catalog())


@app.route("/api/shows/seats", methods=["GET"])
def api_show_seats():
    movie_id = request.args.get("movieId", "").strip()
    theatre_id = request.args.get("theatreId", "").strip()
    show_date = request.args.get("date", "").strip()
    show_time = request.args.get("time", "").strip()

    if not all([movie_id, theatre_id, show_date, show_time]):
        return jsonify({"error": "movieId, theatreId, date, and time are required."}), 400

    booked = storage.get_booked_seats(movie_id, theatre_id, show_date, show_time)
    return jsonify({"bookedSeats": booked})


@app.route("/api/bookings", methods=["POST"])
def api_create_booking():
    data = request.get_json(silent=True) or {}

    movie_id = str(data.get("movieId", "")).strip()
    movie_title = str(data.get("movieTitle", "")).strip()
    theatre_id = str(data.get("theatreId", "")).strip()
    theatre_name = str(data.get("theatreName", "")).strip()
    show_date = str(data.get("date", "")).strip()
    show_time = str(data.get("time", "")).strip()
    seats = data.get("seats") or []
    customer_name = str(data.get("customerName", "")).strip()
    user_email = str(data.get("userEmail", "")).strip().lower()
    payment_method = str(data.get("paymentMethod", "card")).strip()

    if not all([movie_id, movie_title, theatre_id, theatre_name, show_date, show_time]):
        return jsonify({"error": "Complete movie, theatre, date, and showtime details."}), 400

    if not customer_name or not user_email:
        return jsonify({"error": "Customer name and email are required."}), 400

    if not isinstance(seats, list) or len(seats) < 1 or len(seats) > 10:
        return jsonify({"error": "Please select between 1 and 10 seats."}), 400

    if len(seats) != len(set(seats)):
        return jsonify({"error": "Duplicate seats are not allowed."}), 400

    # Server-side seat validation and authoritative pricing
    ticket_subtotal = 0
    for seat_id in seats:
        info = get_seat_category_and_price(seat_id)
        if not info:
            return jsonify({"error": f"Invalid seat identifier: {seat_id}"}), 400
        _, price = info
        ticket_subtotal += price

    convenience_fee = len(seats) * 25
    total_amount = ticket_subtotal + convenience_fee

    try:
        booking = storage.create_booking(
            {
                "movieId": movie_id,
                "movieTitle": movie_title,
                "theatreId": theatre_id,
                "theatreName": theatre_name,
                "date": show_date,
                "time": show_time,
                "seats": seats,
                "totalAmount": total_amount,
                "customerName": customer_name,
                "userEmail": user_email,
                "paymentMethod": payment_method,
            }
        )
    except DuplicateSeatError as exc:
        return jsonify({"error": str(exc)}), 409

    sns_note = sns_service.send_booking_confirmation(booking)
    booking["snsNotification"] = sns_note
    storage.update_booking_sns(booking["bookingId"], sns_note)

    return jsonify({"booking": booking}), 201


@app.route("/api/bookings/mine", methods=["GET"])
def api_my_bookings():
    user = session.get("mm_user")
    email = request.args.get("email") or (user["email"] if user else "")
    if not email:
        return jsonify({"bookings": []})
    return jsonify({"bookings": storage.get_bookings_for_user(email)})


@app.route("/api/auth/me", methods=["GET"])
def api_auth_me():
    return jsonify({"user": session.get("mm_user")})


@app.route("/api/auth/register", methods=["POST"])
def api_auth_register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    phone = str(data.get("phone", "")).strip()

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400

    try:
        user = storage.register_user(name, email, password, phone)
    except AuthError as exc:
        return jsonify({"error": str(exc)}), 409

    session["mm_user"] = user
    return jsonify({"user": user}), 201


@app.route("/api/auth/login", methods=["POST"])
def api_auth_login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    try:
        user = storage.authenticate_user(email, password)
    except AuthError as exc:
        return jsonify({"error": str(exc)}), 401

    session["mm_user"] = user
    return jsonify({"user": user})


@app.route("/api/auth/logout", methods=["POST"])
def api_auth_logout():
    session.pop("mm_user", None)
    return jsonify({"ok": True})


@app.route("/api/admin/overview", methods=["GET"])
def api_admin_overview():
    catalog = storage.get_catalog()
    bookings = storage.get_all_bookings()
    total_revenue = sum(int(b.get("totalAmount", 0)) for b in bookings)
    total_tickets = sum(len(b.get("seats", [])) for b in bookings)
    active_movies = sum(1 for m in catalog["movies"] if m.get("status") == "now_showing")

    return jsonify(
        {
            "stats": {
                "totalBookings": len(bookings),
                "totalTickets": total_tickets,
                "totalRevenue": total_revenue,
                "activeMovies": active_movies,
                "totalTheatres": len(catalog["theatres"]),
            },
            "bookings": bookings,
            "movies": catalog["movies"],
            "theatres": catalog["theatres"],
        }
    )


@app.route("/api/admin/movies", methods=["POST"])
def api_admin_add_movie():
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()
    if not title:
        return jsonify({"error": "Movie title is required."}), 400

    slug = "".join(c if c.isalnum() else "-" for c in title.lower()).strip("-")
    movie = {
        "id": data.get("id") or slug,
        "title": title,
        "tagline": data.get("tagline") or "In Select 3D Laser Auditoriums",
        "description": data.get("description") or "Featured cinema presentation.",
        "genre": data.get("genre") or "Drama",
        "duration": data.get("duration") or "2h 10m",
        "language": data.get("language") or "English",
        "rating": data.get("rating") or "8.5",
        "certificate": data.get("certificate") or "UA 13+",
        "status": data.get("status") or "now_showing",
        "featured": bool(data.get("featured", False)),
        "palette": ["#1D2738", "#C5A46D", "#702D3B"],
        "posterGradient": "linear-gradient(155deg, #3c1f29 0%, #21232b 60%, #141519 100%)",
        "screenVisualTheme": {
            "primary": "#C5A46D",
            "secondary": "#702D3B",
            "accent": "#F5F0E8",
            "sceneLabel": "FEATURE PRESENTATION",
        },
    }
    created = storage.add_movie(movie)
    return jsonify({"movie": created}), 201


@app.route("/api/admin/theatres", methods=["POST"])
def api_admin_add_theatre():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    city = str(data.get("city", "")).strip()
    if not name or not city:
        return jsonify({"error": "Theatre name and city are required."}), 400

    slug = "".join(c if c.isalnum() else "-" for c in name.lower()).strip("-")
    theatre = {
        "id": data.get("id") or slug,
        "name": name,
        "city": city,
        "screenName": data.get("screenName") or "Audi 1 • 3D Laser",
        "address": data.get("address") or city,
        "amenities": data.get("amenities") or ["4K Laser", "Dolby Atmos"],
    }
    return jsonify({"theatre": storage.add_theatre(theatre)}), 201


@app.route("/api/admin/shows/seats", methods=["PUT"])
def api_admin_update_seats():
    data = request.get_json(silent=True) or {}
    movie_id = str(data.get("movieId", "")).strip()
    theatre_id = str(data.get("theatreId", "")).strip()
    show_date = str(data.get("date", "")).strip()
    show_time = str(data.get("time", "")).strip()
    booked_seats = data.get("bookedSeats") or []

    if not all([movie_id, theatre_id, show_date, show_time]):
        return jsonify({"error": "movieId, theatreId, date, and time are required."}), 400

    invalid = [s for s in booked_seats if s not in VALID_SEAT_IDS]
    if invalid:
        return jsonify({"error": f"Invalid seat IDs: {', '.join(invalid)}"}), 400

    updated = storage.set_booked_seats(movie_id, theatre_id, show_date, show_time, booked_seats)
    return jsonify({"ok": True, "bookedSeats": updated})


# =========================================================================
# SPA ENTRY & PRESERVED LEGACY ROUTES
# =========================================================================

@app.route("/")
def home():
    dist_index = os.path.join(FRONTEND_DIST, "index.html")
    if os.path.exists(dist_index):
        return send_from_directory(FRONTEND_DIST, "index.html")
    return render_template("index.html")


@app.route("/assets/<path:filename>")
def frontend_assets(filename):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.exists(os.path.join(assets_dir, filename)):
        return send_from_directory(assets_dir, filename)
    return ("Not found", 404)


def get_database_connection():
    connection = sqlite3.connect(os.path.join(BASE_DIR, "movie_magic.db"))
    connection.row_factory = sqlite3.Row
    return connection


@app.route("/legacy")
def legacy_home():
    return render_template("index.html")


@app.route("/booking")
def booking():
    if "customer_id" not in session:
        return redirect(url_for("login"))
    return render_template("booking.html")


@app.route("/book", methods=["POST"])
def book():
    if "customer_id" not in session:
        return redirect(url_for("login"))

    customer_id = session["customer_id"]
    movie_name = request.form.get("movie_name", "").strip()
    show_date = request.form.get("show_date", "")
    show_time = request.form.get("show_time", "")
    seats = request.form.getlist("seats")

    if not movie_name or not show_date or not show_time:
        return "Please complete all booking details."
    if len(seats) < 1 or len(seats) > 10:
        return "Please select between 1 and 10 seats."

    valid_seats = {
        row + str(number) for row in ["A", "B", "C", "D"] for number in range(1, 9)
    }
    if any(seat not in valid_seats for seat in seats):
        return "Invalid seat selection."
    if len(seats) != len(set(seats)):
        return "Duplicate seats are not allowed."

    tickets = len(seats)
    selected_seats = ",".join(seats)
    connection = get_database_connection()
    try:
        connection.execute("BEGIN IMMEDIATE")
        existing_bookings = connection.execute(
            """
            SELECT seats FROM bookings
            WHERE movie_name = ? AND show_date = ? AND show_time = ?
            """,
            (movie_name, show_date, show_time),
        ).fetchall()
        booked_seats = set()
        for booking_record in existing_bookings:
            if booking_record["seats"]:
                booked_seats.update(booking_record["seats"].split(","))

        unavailable_seats = set(seats).intersection(booked_seats)
        if unavailable_seats:
            connection.rollback()
            return (
                "Sorry! These seats are already booked: "
                + ", ".join(sorted(unavailable_seats))
                + ". Please go back and select different seats."
            )

        cursor = connection.execute(
            """
            INSERT INTO bookings
            (customer_id, movie_name, show_date, show_time, tickets, seats)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (customer_id, movie_name, show_date, show_time, tickets, selected_seats),
        )
        connection.commit()
        booking_id = cursor.lastrowid
    except sqlite3.Error:
        connection.rollback()
        return "A database error occurred. Please try again."
    finally:
        connection.close()

    return render_template(
        "confirmation.html",
        booking_id=booking_id,
        movie_name=movie_name,
        show_date=show_date,
        show_time=show_time,
        tickets=tickets,
        seats=selected_seats,
    )


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        customer_name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        if not customer_name or not email or not password:
            return "Please complete all registration fields."

        hashed_password = generate_password_hash(password)
        connection = get_database_connection()
        try:
            connection.execute(
                "INSERT INTO customers (name, email, password) VALUES (?, ?, ?)",
                (customer_name, email, hashed_password),
            )
            connection.commit()
            return '<h1>Registration Successful!</h1><p>Your account has been created.</p><a href="/login">Login Now</a>'
        except sqlite3.IntegrityError:
            return '<h1>Email Already Registered!</h1><a href="/register">Try Again</a>'
        finally:
            connection.close()

    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        connection = get_database_connection()
        try:
            customer = connection.execute(
                "SELECT * FROM customers WHERE email = ?", (email,)
            ).fetchone()
        finally:
            connection.close()

        if customer and check_password_hash(customer["password"], password):
            session["customer_id"] = customer["id"]
            session["customer_name"] = customer["name"]
            return redirect(url_for("dashboard"))

        return '<h1>Invalid Email or Password</h1><a href="/login">Try Again</a>'

    return render_template("login.html")


@app.route("/dashboard")
def dashboard():
    if "customer_id" not in session:
        return redirect(url_for("login"))
    return render_template("dashboard.html", customer_name=session["customer_name"])


@app.route("/my-bookings")
def my_bookings():
    if "customer_id" not in session:
        return redirect(url_for("login"))
    customer_id = session["customer_id"]
    connection = get_database_connection()
    try:
        bookings = connection.execute(
            "SELECT * FROM bookings WHERE customer_id = ? ORDER BY id DESC",
            (customer_id,),
        ).fetchall()
    finally:
        connection.close()
    return render_template("my_bookings.html", bookings=bookings)


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("home"))


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
