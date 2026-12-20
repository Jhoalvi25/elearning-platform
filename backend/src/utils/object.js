// Quita las claves con valor undefined (campos que el cliente no envió)
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

module.exports = { compact };
