const form = document.getElementById("clientForm");
const message = document.getElementById("formMessage");
const button = document.getElementById("submitButton");
const resultCard = document.getElementById("resultCard");
const copyButton = document.getElementById("copyAccessCode");

let currentAccessCode = "";

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const formData = new FormData(form);
    const photo = document.getElementById("photo").files[0];
    const concern = document.getElementById("concern").value;
    const details = document.getElementById("details").value.trim();

    if (concern === "other" && !details) {
        message.textContent = "Please describe your concern.";
        return;
    }

    if (photo && photo.size > 5 * 1024 * 1024) {
        message.textContent = "Photo must be smaller than 5 MB.";
        return;
    }

    button.disabled = true;
    button.textContent = "SUBMITTING...";
    message.textContent = "";
    resultCard.hidden = true;

    try {
        const response = await fetch("/api/consultation", {
            method: "POST",
            credentials: "same-origin",
            body: formData
        });

        const data = await response.json();

        if (response.status === 401) {
            message.textContent =
                "You already have a patient account. Please sign in to your patient portal before submitting another consultation.";

            const link = document.createElement("a");
            link.href = "/patient.html";
            link.textContent = " Sign in here.";
            message.appendChild(link);

            return;
        }

        if (!response.ok) {
            throw new Error(data.error || "Submission failed.");
        }

        document.getElementById("resultId").textContent =
            "Consultation #" + data.id;

        document.getElementById("resultTreatment").textContent =
            data.treatment;

        currentAccessCode = data.access_code || "";

        document.getElementById("accessCode").textContent =
            currentAccessCode ||
            "Use your existing patient access code.";

        copyButton.hidden = !currentAccessCode;
        copyButton.disabled = !currentAccessCode;
        copyButton.textContent = "COPY ACCESS CODE";

        message.textContent = currentAccessCode
            ? "Please save your private access code. You will use it for all future consultations."
            : "Your consultation has been added to your existing account.";

        resultCard.hidden = false;
        form.reset();

        resultCard.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {
        message.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = "SUBMIT CONSULTATION";
    }
});

copyButton.addEventListener("click", async function() {
    if (!currentAccessCode) {
        return;
    }

    try {
        await navigator.clipboard.writeText(currentAccessCode);
        copyButton.textContent = "COPIED!";
    } catch (error) {
        copyButton.textContent = "SELECT AND COPY THE CODE ABOVE";
    }
});