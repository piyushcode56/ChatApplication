// Small helpers used by the routes.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Read a text field: trims it and limits its length
export function text(value, label, { max = 100, required = true } = {}) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (required && !clean) throw new HttpError(400, `${label} is required`);
  if (clean.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer`);
  return clean;
}

// Checks the fields used by both "register" and "update profile"
export function profileFields(body) {
  const name = text(body.name, 'Name');
  const username = text(body.username, 'Username', { max: 30 }).toLowerCase();
  const email = text(body.email, 'Email', { max: 150 }).toLowerCase();
  const bio = text(body.bio, 'Bio', { max: 300, required: false });
  if (!/^[a-z0-9_]{3,30}$/.test(username)) {
    throw new HttpError(400, 'Username must be 3 to 30 letters, numbers or _');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address');
  return { name, username, email, bio };
}

// Every error ends up here and becomes a JSON reply
export function errorHandler(err, req, res, next) {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That username or email is already taken' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
}
