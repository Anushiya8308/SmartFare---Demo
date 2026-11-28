// ==========================================
// SMARTFARE - BUS TICKETING SYSTEM
// ==========================================

const stops = [
    "Coimbatore",
    "Singanallur",
    "Peelamedu",
    "Hope College",
    "Airport",
    "Sulur"
];

const FARE_PER_STAGE = 10;
const STORAGE_KEY = "smartfareBookings";

// Replace with your actual merchant UPI ID
const MERCHANT_UPI_ID = "yourupi@bank";
const MERCHANT_NAME = "SmartFare Bus";

// ==========================================
// LOCAL STORAGE
// ==========================================

function getBookings() {
    try {
        const bookings = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        return Array.isArray(bookings) ? bookings : [];
    } catch (error) {
        console.error("Unable to read bookings:", error);
        return [];
    }
}

function saveBookings(bookings) {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(bookings)
    );
}

// ==========================================
// DATE
// ==========================================

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// ==========================================
// LOAD BUS STOPS
// ==========================================

function loadStops() {
    const from = document.getElementById("from");
    const to = document.getElementById("to");

    if (!from || !to) return;

    from.innerHTML = '<option value="">Select Boarding Point</option>';
    to.innerHTML = '<option value="">Select Destination</option>';

    stops.forEach((stop, index) => {
        const option1 = document.createElement("option");
        option1.value = index;
        option1.textContent = stop;

        const option2 = document.createElement("option");
        option2.value = index;
        option2.textContent = stop;

        from.appendChild(option1);
        to.appendChild(option2);
    });
}

// ==========================================
// FARE CALCULATION
// ==========================================

function calculateFare() {
    const from = document.getElementById("from").value;
    const to = document.getElementById("to").value;

    const passengers = Number(
        document.getElementById("passengers").value
    );

    let fare = 0;
    let total = 0;

    if (
        from !== "" &&
        to !== "" &&
        from !== to
    ) {
        const distance = Math.abs(
            Number(to) - Number(from)
        );

        fare = distance * FARE_PER_STAGE;

        if (
            Number.isInteger(passengers) &&
            passengers >= 1 &&
            passengers <= 100
        ) {
            total = fare * passengers;
        }
    }

    document.getElementById("fare").textContent =
        "₹" + fare.toFixed(2);

    document.getElementById("totalFare").textContent =
        "₹" + total.toFixed(2);

    // Update payment details if a method is selected
    const selected = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (selected) {
        showPaymentDetails(selected.value);
    }
}

// ==========================================
// NAVIGATION
// ==========================================

function openPage(pageID) {

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedButton = document.querySelector(
        `.nav-btn[data-page="${pageID}"]`
    );

    const selectedPage = document.getElementById(pageID);

    if (!selectedButton || !selectedPage) {
        console.error("Navigation page not found:", pageID);
        return;
    }

    selectedButton.classList.add("active");
    selectedPage.classList.add("active");

    if (pageID === "collection") {
        updateCollection();
    }
}

// ==========================================
// PAYMENT DETAILS
// ==========================================

function showPaymentDetails(method) {

    const paymentDetails =
        document.getElementById("paymentDetails");

    const total = Number(
        document.getElementById("totalFare")
            .textContent.replace(/[₹,]/g, "")
    );

    paymentDetails.classList.remove("hidden");

    if (total <= 0) {
        paymentDetails.innerHTML = `
            <h3>Payment Details</h3>
            <p>Please select your route and passenger count first.</p>
        `;
        return;
    }

    if (method === "Cash to Conductor") {

        paymentDetails.innerHTML = `
            <h3>💵 Cash Payment</h3>

            <h2>₹${total.toFixed(2)}</h2>

            <p>Please pay this amount directly
            to the bus conductor.</p>

            <p><strong>Payment Status: Pending</strong></p>
        `;

        return;
    }

    const upiParameters = new URLSearchParams({
        pa: MERCHANT_UPI_ID,
        pn: MERCHANT_NAME,
        am: total.toFixed(2),
        cu: "INR",
        tn: "SmartFare Ticket"
    });

    const upiLink = "upi://pay?" + upiParameters.toString();

    paymentDetails.innerHTML = `
        <h3>📱 ${method} Payment</h3>

        <h2>₹${total.toFixed(2)}</h2>

        <div id="paymentQR"></div>

        <p>Scan the QR code using your UPI application.</p>

        <a href="${upiLink}" class="upi-link">
            Open UPI App
        </a>

        <p><strong>Payment Status: Pending</strong></p>

        <small>
            Payment must be verified before marking as Paid.
        </small>
    `;

    const qrElement = document.getElementById("paymentQR");

    if (typeof QRCode !== "undefined") {

        new QRCode(qrElement, {
            text: upiLink,
            width: 200,
            height: 200
        });

    } else {

        qrElement.textContent =
            "QR library not loaded. Check your internet connection.";

    }
}

// ==========================================
// DISPLAY TICKET
// ==========================================

function showTicket(ticket, resultElement) {

    resultElement.classList.remove("hidden");

    resultElement.innerHTML = `
        <h2>✅ Ticket Booked Successfully!</h2>

        <div class="ticket-details">

            <h3>SMARTFARE TICKET</h3>

            <p><strong>Ticket ID:</strong> ${ticket.ticketID}</p>

            <p><strong>Date:</strong> ${ticket.date}</p>

            <p><strong>From:</strong> ${ticket.from}</p>

            <p><strong>To:</strong> ${ticket.to}</p>

            <p><strong>Passengers:</strong> ${ticket.passengers}</p>

            <p><strong>Fare Per Person:</strong>
            ₹${ticket.farePerPerson.toFixed(2)}</p>

            <p><strong>Payment Method:</strong>
            ${ticket.paymentMethod}</p>

            <p><strong>Payment Status:</strong>
            ${ticket.paymentStatus}</p>

            <p class="ticket-total">
                Total Fare: ₹${ticket.totalFare.toFixed(2)}
            </p>

        </div>
    `;

    resultElement.scrollIntoView({
        behavior: "smooth"
    });
}

// ==========================================
// BOOK TICKET
// ==========================================

function bookTicket(event) {

    event.preventDefault();

    const from = document.getElementById("from").value;
    const to = document.getElementById("to").value;

    const passengers = Number(
        document.getElementById("passengers").value
    );

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (from === "" || to === "") {
        alert("Please select both bus stops.");
        return;
    }

    if (from === to) {
        alert("Boarding point and destination cannot be the same.");
        return;
    }

    if (
        !Number.isInteger(passengers) ||
        passengers < 1 ||
        passengers > 100
    ) {
        alert("Enter passengers between 1 and 100.");
        return;
    }

    if (!selectedPayment) {
        alert("Please select a payment method.");
        return;
    }

    const distance = Math.abs(
        Number(to) - Number(from)
    );

    const farePerPerson = distance * FARE_PER_STAGE;
    const totalFare = farePerPerson * passengers;

    const bookings = getBookings();

    const maxID = bookings.reduce(
        (max, ticket) =>
            Math.max(max, Number(ticket.ticketID) || 1000),
        1000
    );

    const ticket = {
        ticketID: maxID + 1,
        from: stops[Number(from)],
        to: stops[Number(to)],
        passengers: passengers,
        farePerPerson: farePerPerson,
        totalFare: totalFare,
        date: getToday(),
        paymentMethod: selectedPayment.value,
        paymentStatus: "Pending"
    };

    bookings.push(ticket);
    saveBookings(bookings);

    showTicket(
        ticket,
        document.getElementById("ticketResult")
    );

    document.getElementById("bookingForm").reset();

    document.getElementById("paymentDetails").innerHTML = "";
    document.getElementById("paymentDetails").classList.add("hidden");

    calculateFare();
}

// ==========================================
// SEARCH TICKET
// ==========================================

function searchTicket() {

    const searchID = Number(
        document.getElementById("searchID").value
    );

    const result = document.getElementById("searchResult");

    result.innerHTML = "";

    if (!Number.isInteger(searchID) || searchID < 1001) {
        result.textContent = "Please enter a valid Ticket ID.";
        return;
    }

    const bookings = getBookings();

    const ticket = bookings.find(
        item => Number(item.ticketID) === searchID
    );

    if (ticket) {
        showTicket(ticket, result);
    } else {
        result.textContent = "Ticket not found!";
    }
}

// ==========================================
// DAILY COLLECTION
// ==========================================

function updateCollection() {

    const bookings = getBookings();
    const today = getToday();

    const todayBookings = bookings.filter(
        ticket => ticket.date === today
    );

    let totalTickets = 0;
    let totalPassengers = 0;
    let totalCollection = 0;

    const table = document.getElementById("bookingTable");

    table.innerHTML = "";

    todayBookings.forEach(ticket => {

        totalTickets++;
        totalPassengers += Number(ticket.passengers);
        totalCollection += Number(ticket.totalFare);

        const row = document.createElement("tr");

        const values = [
            ticket.ticketID,
            ticket.from + " - " + ticket.to,
            ticket.passengers,
            "₹" + Number(ticket.totalFare).toFixed(2)
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        table.appendChild(row);
    });

    document.getElementById("totalTickets").textContent =
        totalTickets;

    document.getElementById("totalPassengers").textContent =
        totalPassengers;

    document.getElementById("totalCollection").textContent =
        "₹" + totalCollection.toFixed(2);

    if (todayBookings.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = "No bookings available today.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        table.appendChild(row);
    }
}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // Load bus stops
    loadStops();

    // Navigation buttons
    document.querySelectorAll(".nav-btn").forEach(button => {

        button.type = "button";

        button.addEventListener("click", function () {
            openPage(this.dataset.page);
        });

    });

    // Fare calculation
    document.getElementById("from")
        .addEventListener("change", calculateFare);

    document.getElementById("to")
        .addEventListener("change", calculateFare);

    document.getElementById("passengers")
        .addEventListener("input", calculateFare);

    // Payment selection
    document.querySelectorAll(
        'input[name="paymentMethod"]'
    ).forEach(input => {

        input.addEventListener("change", function () {
            showPaymentDetails(this.value);
        });

    });

    // Booking form
    document.getElementById("bookingForm")
        .addEventListener("submit", bookTicket);

    // Search button
    document.getElementById("searchBtn")
        .addEventListener("click", searchTicket);

    // Initial calculations
    calculateFare();
    updateCollection();

    console.log("SmartFare website loaded successfully!");

});