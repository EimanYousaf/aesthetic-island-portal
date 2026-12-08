const loginForm = document.getElementById("patientLoginForm");
const loginSection = document.getElementById("loginSection");
const consultationSection = document.getElementById("consultationSection");
const loginError = document.getElementById("loginError");
const consultationError = document.getElementById("consultationError");
const loginButton = document.getElementById("loginButton");
const bookingLink = document.getElementById("bookingLink");

const BOOKING_URL = "https://www.joinblvd.com/b/aesthticisland/widget#/visit-type";

let consultations = [];

const historyLabel = document.createElement("label");
historyLabel.textContent = "Your Consultation History";
historyLabel.htmlFor = "consultationHistory";
historyLabel.style.display = "block";
historyLabel.style.marginTop = "20px";

const historySelect = document.createElement("select");
historySelect.id = "consultationHistory";
historySelect.style.width = "100%";
historySelect.style.padding = "12px";
historySelect.style.marginBottom = "20px";

const welcomeName = document.getElementById("welcomeName");

welcomeName.after(historyLabel, historySelect);

const newConsultation = document.createElement("a");
newConsultation.href = "/";
newConsultation.textContent = "Submit a New Consultation";
newConsultation.style.display = "block";
newConsultation.style.marginBottom = "20px";

historySelect.after(newConsultation);

function displayConsultation(data) {
    document.getElementById("welcomeName").textContent =
        "Welcome, " + (data.name || "Client");

    document.getElementById("patientStatus").textContent =
        data.status || "Pending";

    document.getElementById("patientConcern").textContent =
        data.concern || "Not provided";

    document.getElementById("patientDetails").textContent =
        data.details || "No additional message provided.";

    const hasReview = Boolean(
        data.np_message && data.np_treatments
    );

    document.getElementById("pendingSection").hidden = hasReview;
    document.getElementById("reviewSection").hidden = !hasReview;

    document.getElementById("evaMessage").textContent =
        data.np_message || "";

    document.getElementById("evaTreatments").textContent =
        data.np_treatments || "";

    document.getElementById("evaPrices").textContent =
        hasReview
            ? data.np_prices || "Please contact us for pricing."
            : "";

    bookingLink.href = BOOKING_URL;
    bookingLink.hidden = !hasReview;
}

function clearConsultations() {
    consultations = [];
    historySelect.replaceChildren();

    [
        "welcomeName",
        "patientStatus",
        "patientConcern",
        "patientDetails",
        "evaMessage",
        "evaTreatments",
        "evaPrices"
    ].forEach(function(id) {
        document.getElementById(id).textContent = "";
    });

    consultationSection.hidden = true;
    loginSection.hidden = false;
    bookingLink.hidden = true;
}

historySelect.addEventListener("change", function() {
    const selected = consultations.find(
        item => String(item.id) === historySelect.value
    );

    if (selected) {
        displayConsultation(selected);
    }
});

async function loadConsultation() {
    consultationError.textContent = "";

    try {
        const response = await fetch("/api/patient/consultations", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            clearConsultations();
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Could not load consultations."
            );
        }

        if (!Array.isArray(data)) {
            throw new Error("Invalid consultation history.");
        }

        const previousSelection = historySelect.value;

        consultations = data;
        historySelect.replaceChildren();

        loginSection.hidden = true;
        consultationSection.hidden = false;

        if (!consultations.length) {
            consultationError.textContent =
                "No consultations found.";
            return;
        }

        consultations.forEach(function(item) {
            const option = document.createElement("option");

            option.value = String(item.id);

            option.textContent =
                "Consultation #" + item.id +
                " | " + item.concern +
                " | " + item.status;

            historySelect.appendChild(option);
        });

        const selected = consultations.find(
            item => String(item.id) === previousSelection
        ) || consultations[0];

        historySelect.value = String(selected.id);

        displayConsultation(selected);

    } catch (error) {
        const wasLoggedIn = !consultationSection.hidden;

        clearConsultations();

        if (wasLoggedIn) {
            loginError.textContent = error.message;
        } else {
            loginError.textContent =
                "Unable to load your portal. Please try again.";
        }
    }
}

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    loginError.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "SIGNING IN...";

    try {
        const response = await fetch("/api/patient/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({
                phone: document.getElementById("patientPhone").value,
                access_code: document.getElementById("patientCode").value
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Login failed.");
        }

        document.getElementById("patientCode").value = "";

        await loadConsultation();

    } catch (error) {
        loginError.textContent = error.message;
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "VIEW MY CONSULTATIONS";
    }
});

document.getElementById("refreshButton").addEventListener(
    "click",
    loadConsultation
);

document.getElementById("logoutButton").addEventListener(
    "click",
    async function() {
        try {
            const response = await fetch("/api/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Logout failed. Please try again.");
            }

            clearConsultations();
            loginForm.reset();
            loginError.textContent = "";

        } catch (error) {
            consultationError.textContent = error.message;
        }
    }
);

loadConsultation();