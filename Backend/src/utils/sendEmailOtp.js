const transporter = {
    sendMail: async ({ from, to, subject, text, html }) => {
        const toList = (Array.isArray(to) ? to : [to]).map((email) => ({ email }));

        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                accept: "application/json",
                "content-type": "application/json",
                "api-key": process.env.BREVO_API_KEY,
            },
            body: JSON.stringify({
                sender: {
                    name: "KhataBook Wholesale",
                    email: from || process.env.EMAIL_USER,
                },
                to: toList,
                subject,
                textContent: text,
                htmlContent: html,
            }),
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`Brevo email failed (${res.status}): ${errText}`);
        }

        const data = await res.json();

        // Same shape nodemailer returned, so controllers using `.accepted` keep working
        return {
            ...data,
            accepted: toList.map((t) => t.email),
            rejected: [],
        };
    },
};

module.exports = { transporter };