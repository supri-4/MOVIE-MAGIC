import json
import logging
import sqlite3
import uuid
from datetime import datetime, timezone

from werkzeug.security import check_password_hash, generate_password_hash

from backend.seed_data import (
    DEFAULT_MOVIES,
    DEFAULT_THEATRES,
    get_initial_booked_seats,
)

try:
    import boto3
    from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
except ImportError:  # pragma: no cover
    boto3 = None
    BotoCoreError = ClientError = NoCredentialsError = Exception

logger = logging.getLogger(__name__)


def build_show_key(movie_id: str, theatre_id: str, date: str, time: str) -> str:
    return f"{movie_id}__{theatre_id}__{date}__{time}"


class DuplicateSeatError(Exception):
    pass


class AuthError(Exception):
    pass


class SQLiteStorage:
    mode = "sqlite"

    def __init__(self, db_path: str):
        self.db_path = db_path
        self._init_schema()

    def _connect(self):
        conn = sqlite3.connect(self.db_path, timeout=15)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self):
        conn = self._connect()
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    phone TEXT DEFAULT '',
                    password_hash TEXT NOT NULL,
                    role TEXT DEFAULT 'customer',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS movies (
                    id TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS theatres (
                    id TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS show_seats (
                    show_key TEXT PRIMARY KEY,
                    booked_seats_json TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS bookings (
                    booking_id TEXT PRIMARY KEY,
                    user_email TEXT NOT NULL,
                    customer_name TEXT NOT NULL,
                    movie_id TEXT NOT NULL,
                    movie_title TEXT NOT NULL,
                    theatre_id TEXT NOT NULL,
                    theatre_name TEXT NOT NULL,
                    show_date TEXT NOT NULL,
                    show_time TEXT NOT NULL,
                    seats_json TEXT NOT NULL,
                    total_amount INTEGER NOT NULL,
                    status TEXT NOT NULL,
                    payment_method TEXT NOT NULL,
                    sns_notification TEXT DEFAULT '',
                    created_at TEXT NOT NULL
                );
                """
            )

            m_count = conn.execute("SELECT COUNT(*) FROM movies").fetchone()[0]
            if m_count == 0:
                for movie in DEFAULT_MOVIES:
                    conn.execute(
                        "INSERT INTO movies (id, payload_json) VALUES (?, ?)",
                        (movie["id"], json.dumps(movie)),
                    )

            t_count = conn.execute("SELECT COUNT(*) FROM theatres").fetchone()[0]
            if t_count == 0:
                for theatre in DEFAULT_THEATRES:
                    conn.execute(
                        "INSERT INTO theatres (id, payload_json) VALUES (?, ?)",
                        (theatre["id"], json.dumps(theatre)),
                    )

            conn.commit()
        finally:
            conn.close()

    def get_catalog(self):
        conn = self._connect()
        try:
            movies = [
                json.loads(r["payload_json"])
                for r in conn.execute("SELECT payload_json FROM movies").fetchall()
            ]
            theatres = [
                json.loads(r["payload_json"])
                for r in conn.execute("SELECT payload_json FROM theatres").fetchall()
            ]
            return {"movies": movies, "theatres": theatres}
        finally:
            conn.close()

    def add_movie(self, movie: dict) -> dict:
        conn = self._connect()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO movies (id, payload_json) VALUES (?, ?)",
                (movie["id"], json.dumps(movie)),
            )
            conn.commit()
            return movie
        finally:
            conn.close()

    def add_theatre(self, theatre: dict) -> dict:
        conn = self._connect()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO theatres (id, payload_json) VALUES (?, ?)",
                (theatre["id"], json.dumps(theatre)),
            )
            conn.commit()
            return theatre
        finally:
            conn.close()

    def get_booked_seats(self, movie_id: str, theatre_id: str, date: str, time: str) -> list:
        show_key = build_show_key(movie_id, theatre_id, date, time)
        conn = self._connect()
        try:
            row = conn.execute(
                "SELECT booked_seats_json FROM show_seats WHERE show_key = ?",
                (show_key,),
            ).fetchone()
            if row:
                return json.loads(row["booked_seats_json"])
            initial = get_initial_booked_seats(movie_id, theatre_id, date, time)
            conn.execute(
                "INSERT OR IGNORE INTO show_seats (show_key, booked_seats_json) VALUES (?, ?)",
                (show_key, json.dumps(initial)),
            )
            conn.commit()
            return initial
        finally:
            conn.close()

    def set_booked_seats(self, movie_id: str, theatre_id: str, date: str, time: str, seats: list):
        show_key = build_show_key(movie_id, theatre_id, date, time)
        cleaned = sorted(set(seats))
        conn = self._connect()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO show_seats (show_key, booked_seats_json) VALUES (?, ?)",
                (show_key, json.dumps(cleaned)),
            )
            conn.commit()
            return cleaned
        finally:
            conn.close()

    def create_booking(self, payload: dict) -> dict:
        show_key = build_show_key(
            payload["movieId"], payload["theatreId"], payload["date"], payload["time"]
        )
        requested_seats = payload["seats"]
        conn = self._connect()
        try:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute(
                "SELECT booked_seats_json FROM show_seats WHERE show_key = ?",
                (show_key,),
            ).fetchone()
            if row:
                current_booked = set(json.loads(row["booked_seats_json"]))
            else:
                current_booked = set(
                    get_initial_booked_seats(
                        payload["movieId"], payload["theatreId"], payload["date"], payload["time"]
                    )
                )

            conflicts = sorted(current_booked.intersection(requested_seats))
            if conflicts:
                conn.rollback()
                raise DuplicateSeatError(
                    f"Seats already booked: {', '.join(conflicts)}. Please choose different seats."
                )

            updated_booked = sorted(current_booked.union(requested_seats))
            conn.execute(
                "INSERT OR REPLACE INTO show_seats (show_key, booked_seats_json) VALUES (?, ?)",
                (show_key, json.dumps(updated_booked)),
            )

            booking_id = f"MM3D-{uuid.uuid4().hex[:6].upper()}"
            created_at = datetime.now(timezone.utc).isoformat()
            booking_record = {
                "bookingId": booking_id,
                "userEmail": payload["userEmail"],
                "customerName": payload["customerName"],
                "movieId": payload["movieId"],
                "movieTitle": payload["movieTitle"],
                "theatreId": payload["theatreId"],
                "theatreName": payload["theatreName"],
                "date": payload["date"],
                "time": payload["time"],
                "seats": requested_seats,
                "totalAmount": payload["totalAmount"],
                "status": "CONFIRMED",
                "paymentMethod": payload.get("paymentMethod", "card"),
                "snsNotification": payload.get("snsNotification", ""),
                "createdAt": created_at,
            }

            conn.execute(
                """
                INSERT INTO bookings (
                    booking_id, user_email, customer_name, movie_id, movie_title,
                    theatre_id, theatre_name, show_date, show_time, seats_json,
                    total_amount, status, payment_method, sns_notification, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    booking_id,
                    booking_record["userEmail"],
                    booking_record["customerName"],
                    booking_record["movieId"],
                    booking_record["movieTitle"],
                    booking_record["theatreId"],
                    booking_record["theatreName"],
                    booking_record["date"],
                    booking_record["time"],
                    json.dumps(requested_seats),
                    booking_record["totalAmount"],
                    booking_record["status"],
                    booking_record["paymentMethod"],
                    booking_record["snsNotification"],
                    created_at,
                ),
            )
            conn.commit()
            return booking_record
        except DuplicateSeatError:
            raise
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def update_booking_sns(self, booking_id: str, note: str):
        conn = self._connect()
        try:
            conn.execute(
                "UPDATE bookings SET sns_notification = ? WHERE booking_id = ?",
                (note, booking_id),
            )
            conn.commit()
        finally:
            conn.close()

    def _row_to_booking(self, r):
        return {
            "bookingId": r["booking_id"],
            "userEmail": r["user_email"],
            "customerName": r["customer_name"],
            "movieId": r["movie_id"],
            "movieTitle": r["movie_title"],
            "theatreId": r["theatre_id"],
            "theatreName": r["theatre_name"],
            "date": r["show_date"],
            "time": r["show_time"],
            "seats": json.loads(r["seats_json"]),
            "totalAmount": r["total_amount"],
            "status": r["status"],
            "paymentMethod": r["payment_method"],
            "snsNotification": r["sns_notification"],
            "createdAt": r["created_at"],
        }

    def get_bookings_for_user(self, email: str) -> list:
        conn = self._connect()
        try:
            rows = conn.execute(
                "SELECT * FROM bookings WHERE user_email = ? ORDER BY created_at DESC",
                (email.lower(),),
            ).fetchall()
            return [self._row_to_booking(r) for r in rows]
        finally:
            conn.close()

    def get_all_bookings(self) -> list:
        conn = self._connect()
        try:
            rows = conn.execute(
                "SELECT * FROM bookings ORDER BY created_at DESC"
            ).fetchall()
            return [self._row_to_booking(r) for r in rows]
        finally:
            conn.close()

    def register_user(self, name: str, email: str, password: str, phone: str = "") -> dict:
        email = email.lower().strip()
        conn = self._connect()
        try:
            existing = conn.execute(
                "SELECT id FROM users WHERE email = ?", (email,)
            ).fetchone()
            if existing:
                raise AuthError("An account with this email already exists.")

            user_id = f"usr-{uuid.uuid4().hex[:8]}"
            created_at = datetime.now(timezone.utc).isoformat()
            role = "admin" if "admin" in email else "customer"
            conn.execute(
                """
                INSERT INTO users (id, name, email, phone, password_hash, role, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (user_id, name.strip(), email, phone.strip(), generate_password_hash(password), role, created_at),
            )
            conn.commit()
            return {
                "id": user_id,
                "name": name.strip(),
                "email": email,
                "phone": phone.strip(),
                "role": role,
                "createdAt": created_at,
            }
        finally:
            conn.close()

    def authenticate_user(self, email: str, password: str) -> dict:
        email = email.lower().strip()
        conn = self._connect()
        try:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
            if not row or not check_password_hash(row["password_hash"], password):
                raise AuthError("Invalid email or password.")
            return {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "phone": row["phone"],
                "role": row["role"],
                "createdAt": row["created_at"],
            }
        finally:
            conn.close()


class DynamoDBStorage:
    mode = "dynamodb"

    def __init__(self, region_name: str, table_prefix: str = "MovieMagic_"):
        if boto3 is None:
            raise RuntimeError("boto3 is required for DynamoDBStorage")
        self.region_name = region_name
        self.prefix = table_prefix
        self.ddb = boto3.resource("dynamodb", region_name=region_name)

        self.users_table = self.ddb.Table(f"{self.prefix}Users")
        self.movies_table = self.ddb.Table(f"{self.prefix}Movies")
        self.theatres_table = self.ddb.Table(f"{self.prefix}Theatres")
        self.shows_table = self.ddb.Table(f"{self.prefix}Shows")
        self.bookings_table = self.ddb.Table(f"{self.prefix}Bookings")

        self.movies_table.load()
        self._seed_if_empty()

    def _seed_if_empty(self):
        scan_m = self.movies_table.scan(Limit=1)
        if not scan_m.get("Items"):
            for movie in DEFAULT_MOVIES:
                self.movies_table.put_item(Item=movie)
        scan_t = self.theatres_table.scan(Limit=1)
        if not scan_t.get("Items"):
            for theatre in DEFAULT_THEATRES:
                self.theatres_table.put_item(Item=theatre)

    def get_catalog(self):
        movies = self.movies_table.scan().get("Items", [])
        theatres = self.theatres_table.scan().get("Items", [])
        return {"movies": movies, "theatres": theatres}

    def add_movie(self, movie: dict) -> dict:
        self.movies_table.put_item(Item=movie)
        return movie

    def add_theatre(self, theatre: dict) -> dict:
        self.theatres_table.put_item(Item=theatre)
        return theatre

    def get_booked_seats(self, movie_id: str, theatre_id: str, date: str, time: str) -> list:
        show_key = build_show_key(movie_id, theatre_id, date, time)
        resp = self.shows_table.get_item(Key={"showKey": show_key})
        item = resp.get("Item")
        if item:
            return list(item.get("bookedSeats", []))
        initial = get_initial_booked_seats(movie_id, theatre_id, date, time)
        self.shows_table.put_item(
            Item={"showKey": show_key, "bookedSeats": initial}
        )
        return initial

    def set_booked_seats(self, movie_id: str, theatre_id: str, date: str, time: str, seats: list):
        show_key = build_show_key(movie_id, theatre_id, date, time)
        cleaned = sorted(set(seats))
        self.shows_table.put_item(Item={"showKey": show_key, "bookedSeats": cleaned})
        return cleaned

    def create_booking(self, payload: dict) -> dict:
        show_key = build_show_key(
            payload["movieId"], payload["theatreId"], payload["date"], payload["time"]
        )
        requested_seats = payload["seats"]

        resp = self.shows_table.get_item(Key={"showKey": show_key})
        item = resp.get("Item")
        if item:
            current_list = list(item.get("bookedSeats", []))
            version = int(item.get("version", 0))
        else:
            current_list = get_initial_booked_seats(
                payload["movieId"], payload["theatreId"], payload["date"], payload["time"]
            )
            version = 0

        conflicts = sorted(set(current_list).intersection(requested_seats))
        if conflicts:
            raise DuplicateSeatError(
                f"Seats already booked: {', '.join(conflicts)}. Please choose different seats."
            )

        updated_booked = sorted(set(current_list).union(requested_seats))
        try:
            if item:
                self.shows_table.put_item(
                    Item={"showKey": show_key, "bookedSeats": updated_booked, "version": version + 1},
                    ConditionExpression="attribute_not_exists(version) OR version = :v",
                    ExpressionAttributeValues={":v": version},
                )
            else:
                self.shows_table.put_item(
                    Item={"showKey": show_key, "bookedSeats": updated_booked, "version": 1},
                    ConditionExpression="attribute_not_exists(showKey)",
                )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise DuplicateSeatError("Seat availability changed concurrently. Please retry.")
            raise

        booking_id = f"MM3D-{uuid.uuid4().hex[:6].upper()}"
        created_at = datetime.now(timezone.utc).isoformat()
        booking_record = {
            "bookingId": booking_id,
            "userEmail": payload["userEmail"],
            "customerName": payload["customerName"],
            "movieId": payload["movieId"],
            "movieTitle": payload["movieTitle"],
            "theatreId": payload["theatreId"],
            "theatreName": payload["theatreName"],
            "date": payload["date"],
            "time": payload["time"],
            "seats": requested_seats,
            "totalAmount": int(payload["totalAmount"]),
            "status": "CONFIRMED",
            "paymentMethod": payload.get("paymentMethod", "card"),
            "snsNotification": payload.get("snsNotification", ""),
            "createdAt": created_at,
        }
        self.bookings_table.put_item(Item=booking_record)
        return booking_record

    def update_booking_sns(self, booking_id: str, note: str):
        self.bookings_table.update_item(
            Key={"bookingId": booking_id},
            UpdateExpression="SET snsNotification = :n",
            ExpressionAttributeValues={":n": note},
        )

    def get_bookings_for_user(self, email: str) -> list:
        from boto3.dynamodb.conditions import Attr

        resp = self.bookings_table.scan(FilterExpression=Attr("userEmail").eq(email.lower()))
        items = resp.get("Items", [])
        return sorted(items, key=lambda x: x.get("createdAt", ""), reverse=True)

    def get_all_bookings(self) -> list:
        items = self.bookings_table.scan().get("Items", [])
        return sorted(items, key=lambda x: x.get("createdAt", ""), reverse=True)

    def register_user(self, name: str, email: str, password: str, phone: str = "") -> dict:
        email = email.lower().strip()
        user_id = f"usr-{uuid.uuid4().hex[:8]}"
        created_at = datetime.now(timezone.utc).isoformat()
        role = "admin" if "admin" in email else "customer"
        item = {
            "email": email,
            "id": user_id,
            "name": name.strip(),
            "phone": phone.strip(),
            "passwordHash": generate_password_hash(password),
            "role": role,
            "createdAt": created_at,
        }
        try:
            self.users_table.put_item(
                Item=item,
                ConditionExpression="attribute_not_exists(email)",
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise AuthError("An account with this email already exists.")
            raise
        return {k: v for k, v in item.items() if k != "passwordHash"}

    def authenticate_user(self, email: str, password: str) -> dict:
        email = email.lower().strip()
        resp = self.users_table.get_item(Key={"email": email})
        item = resp.get("Item")
        if not item or not check_password_hash(item.get("passwordHash", ""), password):
            raise AuthError("Invalid email or password.")
        return {k: v for k, v in item.items() if k != "passwordHash"}


def create_storage(config) -> object:
    if config.STORAGE_MODE == "sqlite":
        return SQLiteStorage(config.SQLITE_DB_PATH)

    if config.STORAGE_MODE in ("dynamodb", "auto") and boto3 is not None:
        try:
            ddb_storage = DynamoDBStorage(
                region_name=config.AWS_REGION,
                table_prefix=config.DYNAMODB_TABLE_PREFIX,
            )
            logger.info("Connected to Amazon DynamoDB (%s)", config.AWS_REGION)
            return ddb_storage
        except (BotoCoreError, ClientError, NoCredentialsError, Exception) as exc:
            if config.STORAGE_MODE == "dynamodb":
                raise
            logger.info("DynamoDB not configured locally (%s); using SQLite dev mode.", exc)

    return SQLiteStorage(config.SQLITE_DB_PATH)
