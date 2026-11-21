// Validates req.body with a Zod schema. Unknown fields (like role) are removed.
export const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
};

// Validates req.query with a Zod schema. Clean values are in req.validatedQuery.
export const validateQuery = (schema) => (req, res, next) => {
  try {
    req.validatedQuery = schema.parse(req.query);
    next();
  } catch (err) {
    next(err);
  }
};

// Validates req.params with a Zod schema. Clean values are in req.validatedParams.
export const validateParams = (schema) => (req, res, next) => {
  try {
    req.validatedParams = schema.parse(req.params);
    next();
  } catch (err) {
    next(err);
  }
};