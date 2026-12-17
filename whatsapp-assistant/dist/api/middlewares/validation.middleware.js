import { validateAssistantMessageBody, } from "../validators/assistant.validator.js";
export const validateAssistantRequest = (req, res, next) => {
    const error = validateAssistantMessageBody(req.body);
    if (error) {
        res.status(400).json({
            success: false,
            message: "Validation failed.",
            error,
        });
        return;
    }
    next();
};
//# sourceMappingURL=validation.middleware.js.map