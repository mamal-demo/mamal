/** Small shared helpers with no storage attached. */
export const nowISO = () => new Date().toISOString();
export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
