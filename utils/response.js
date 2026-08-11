const SERVER_ERROR_MESSAGE = 'Lỗi server';

const sendSuccess = (res, payload = {}, status = 200) =>
    res.status(status).json({ success: true, ...payload });

const sendError = (res, status, message) =>
    res.status(status).json({ success: false, message });

// Log lỗi kèm ngữ cảnh rồi trả về 500
const sendServerError = (res, context, error, message = SERVER_ERROR_MESSAGE) => {
    console.error(`${context}:`, error);
    return sendError(res, 500, message);
};

module.exports = {
    SERVER_ERROR_MESSAGE,
    sendSuccess,
    sendError,
    sendServerError
};
