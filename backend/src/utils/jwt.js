const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/env');

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role.name }, jwtConfig.secret, {
    expiresIn: jwtConfig.expiresIn,
  });

const verifyToken = (token) => jwt.verify(token, jwtConfig.secret);

module.exports = { signToken, verifyToken };
