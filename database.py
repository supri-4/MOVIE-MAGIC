<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Book Tickets - Movie Magic</title>

    <link rel="stylesheet"
          href="{{ url_for('static', filename='style.css') }}">
</head>

<body>

    <nav class="navbar">
        <h2 class="logo">🎬 Movie Magic</h2>

        <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/dashboard">Dashboard</a></li>
            <li><a href="/my-bookings">My Bookings</a></li>
        </ul>
    </nav>

    <section class="booking-section">

        <h1>Book Your Movie Tickets</h1>
        <p>Select your movie, show and favourite seats.</p>

        <form action="/book" method="POST">

            <!-- CUSTOMER NAME -->
            <label for="customer_name">Your Name</label>

            <input
                type="text"
                id="customer_name"
                name="customer_name"
                placeholder="Enter your name"
                required
            >

            <!-- MOVIE SELECTION -->
            <label for="movie_name">Select Movie</label>

            <select id="movie_name" name="movie_name" required>
                <option value="">Choose a movie</option>
                <option value="Action Movie">Action Movie</option>
                <option value="Comedy Movie">Comedy Movie</option>
                <option value="Drama Movie">Drama Movie</option>
            </select>

            <!-- DATE -->
            <label for="show_date">Select Date</label>

            <input
                type="date"
                id="show_date"
                name="show_date"
                required
            >

            <!-- SHOW TIME -->
            <label for="show_time">Select Show Time</label>

            <select id="show_time" name="show_time" required>
                <option value="">Choose show time</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="2:00 PM">2:00 PM</option>
                <option value="6:00 PM">6:00 PM</option>
                <option value="9:00 PM">9:00 PM</option>
            </select>

            <!-- SEAT SELECTION -->
            <h2>Select Your Seats</h2>

            <div class="screen">
                SCREEN THIS WAY
            </div>

            <div class="seat-layout">

                {% for row in ["A", "B", "C", "D"] %}

                    <div class="seat-row">

                        <span class="row-label">{{ row }}</span>

                        {% for number in range(1, 9) %}

                            <label class="seat">

                                <input
                                    type="checkbox"
                                    name="seats"
                                    value="{{ row }}{{ number }}"
                                    class="seat-checkbox"
                                >

                                <span>{{ number }}</span>

                            </label>

                        {% endfor %}

                    </div>

                {% endfor %}

            </div>

            <!-- SELECTED SEATS -->
            <p>
                Selected seats:
                <strong id="selectedSeats">None</strong>
            </p>

            <!-- TICKET COUNT -->
            <p>
                Total tickets:
                <strong id="ticketCount">0</strong>
            </p>

            <!-- CONFIRM BOOKING -->
            <button type="submit">
                Confirm Booking
            </button>

        </form>

    </section>

    <!-- JAVASCRIPT -->
    <script>

        const seatCheckboxes =
            document.querySelectorAll(".seat-checkbox");

        function updateSeats() {

            let selected = [];

            seatCheckboxes.forEach(function(seat) {

                if (seat.checked) {
                    selected.push(seat.value);
                }

            });

            document.getElementById("selectedSeats").textContent =
                selected.length > 0
                ? selected.join(", ")
                : "None";

            document.getElementById("ticketCount").textContent =
                selected.length;

        }

        seatCheckboxes.forEach(function(seat) {

            seat.addEventListener("change", function() {

                const selectedCount =
                    document.querySelectorAll(
                        ".seat-checkbox:checked"
                    ).length;

                if (selectedCount > 10) {

                    seat.checked = false;

                    alert("You can select a maximum of 10 seats.");

                }

                updateSeats();

            });

        });

        // Prevent submission without selecting seats
        document.querySelector("form").addEventListener(
            "submit",
            function(event) {

                const selectedCount =
                    document.querySelectorAll(
                        ".seat-checkbox:checked"
                    ).length;

                if (selectedCount < 1 || selectedCount > 10) {

                    event.preventDefault();

                    alert("Please select between 1 and 10 seats.");

                }

            }
        );

    </script>

</body>
</html> 