const asyncHandler = require("../utils/asyncHandler.js")
const User = require("../models/user.model.js")
const { sendOtp } = require("../utils/sendotp.js");
const OtpSchema = require("../models/OtpSchema.js");
const { Invitation, Connection } = require("../models/InvitationSchema.js")
const Transaction = require("../models/transcationSchema.js")
const Payment = require("../models/paymentSchema.js")


const GetDashboardDetails = asyncHandler(async (req, res) => {

    const { _id, username, role } = req.user

    if (role === 'merchant') {
        const balances = await Connection.findOne({ merchantId: _id })

        // Merchant not connected to any storeman yet
        if (!balances) {
            return res.status(200).json({
                message: 'Not connected yet',
                body: {
                    merchant: { name: username, store: "", addresses: "", phonenumber: "" },
                    summary: { totalCredit: 0, totalPaid: 0, outstanding: 0 },
                    submissions: []
                }
            })
        }

        const storeman = await User.findById(balances.storemanID)
            .select("username storename addresses phonenumber")

        const payment = await Payment.find({ merchantId: _id })
            .select("status createdAt notes amount paymentType")

        return res.status(200).json({
            message: 'Done',
            body: {
                merchant: {
                    name: username,
                    store: storeman?.storename ||  "",
                    storemanusername:storeman?.username||"",
                    addresses: storeman?.addresses,
                    phonenumber: storeman?.phonenumber,
                },
                summary: {
                    totalCredit: balances.totalamount,
                    totalPaid: balances.totalpaid,
                    outstanding: balances.totalamount - balances.totalpaid
                },
                submissions: payment
            }
        })
    }

    // ---------- storeman ----------
    const balances = await Connection.find({ storemanID: _id })
        .select("totalamount totalpaid")

    let alltotalamount = 0
    let alltotalpaid = 0

    balances.forEach((user) => {
        alltotalamount += user.totalamount || 0
        alltotalpaid += user.totalpaid || 0
    })

    const now = new Date();

    // Build the last 7 months, then query all of them in parallel
    const months = [];
    for (let i = 6; i >= 0; i--) {
        months.push({
            start: new Date(now.getFullYear(), now.getMonth() - i, 1),
            end: new Date(now.getFullYear(), now.getMonth() - i + 1, 1),
        });
    }

    const chart = await Promise.all(
        months.map(async ({ start, end }) => {
            const [transactions, approvedPayments] = await Promise.all([
                Transaction.find({
                    storemanId: _id,
                    type: "Purchase",
                    createdAt: { $gte: start, $lt: end }
                }).select("amount"),

                Payment.find({
                    storemanId: _id,
                    status: "Approve",
                    createdAt: { $gte: start, $lt: end }
                }).select("amount")
            ]);

            const credit = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
            const payments = approvedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

            return {
                month: start.toLocaleString("en-IN", { month: "short" }),
                year: start.getFullYear(),
                credit,
                payments
            };
        })
    );

    return res.status(200).json({
        message: 'Dashboard data',
        body: {
            username: username,
            stats: {
                totalCredit: alltotalamount,
                paymentsReceived: alltotalpaid,
                outstanding: alltotalamount - alltotalpaid,
                merchants: balances.length
            },
            chart
        }
    })
})


module.exports = { GetDashboardDetails }