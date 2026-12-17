export const errorHandler = (error, _req, res, _next) => {
    console.error("API Error:", error);
    if (res.headersSent) {
        return;
    }
    res.status(500).json({
        success: false,
        message: "Internal server error.",
    });
};
//# sourceMappingURL=error.middleware.js.map