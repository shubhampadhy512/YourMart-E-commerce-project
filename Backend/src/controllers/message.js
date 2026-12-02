const asyncHandler = require("../utils/asyncHandler.js");
const Notification = require("../models/notification.js");

const Listofmessage = asyncHandler(async (req, res) => {
    const user_id = req.user?._id;

    if (!user_id) {
        return res.status(401).json({
            message: "Unauthorized"
        });
    }
    const lengthunread = await Notification.find({
        receiverId: user_id,
        isRead: false
    }).sort({ createdAt: -1 });

    const notifications = await Notification.find({
        receiverId: user_id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
        info: notifications,
        unreadmessagelength: lengthunread.length,
        message: "All unread notifications"
    });
});

const NormalMessageSeen = asyncHandler(async (req, res) => {
    const { _id } = req.user;

    await Notification.updateMany(
        {
            receiverId: _id,
            type: { $in: ['Normal', 'Payment', 'SalesRoleRequest'] },
            isRead: false
        },
        {
            $set: {
                isRead: true
            }
        }
    );

    const modifiednotification = await Notification.find({
        receiverId: _id,
        isRead: false
    })

    return res.status(200).json({
        message: 'Normal notifications marked as read',
        modified: modifiednotification
    });
});

module.exports = { Listofmessage, NormalMessageSeen };