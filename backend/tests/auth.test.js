import { describe, it, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
process.env.NODE_ENV = "development";

import User from "../src/models/user.model.js";
import { generateToken } from "../src/lib/utils.js";
import { protectRoute } from "../src/middleware/auth.middleware.js";
import { signup, login, logout, checkAuth } from "../src/controllers/auth.controller.js";

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, options) {
      this.cookies[name] = { value, options };
      return this;
    },
  };
  return res;
}

describe("Auth utilities, middleware, and controllers", () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it("generateToken signs a JWT and sets an httpOnly cookie", () => {
    const res = createMockRes();
    const token = generateToken("507f1f77bcf86cd799439011", res);

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decoded.userId, "507f1f77bcf86cd799439011");
    assert.equal(res.cookies.jwt.value, token);
    assert.equal(res.cookies.jwt.options.httpOnly, true);
    assert.equal(res.cookies.jwt.options.sameSite, "strict");
  });

  it("protectRoute returns 401 when token is missing or invalid", async () => {
    const reqNoToken = { cookies: {} };
    const resNoToken = createMockRes();
    let nextCalled = false;

    await protectRoute(reqNoToken, resNoToken, () => {
      nextCalled = true;
    });
    assert.equal(resNoToken.statusCode, 401);
    assert.equal(nextCalled, false);

    const reqBadToken = { cookies: { jwt: "invalid.token.value" } };
    const resBadToken = createMockRes();
    await protectRoute(reqBadToken, resBadToken, () => {
      nextCalled = true;
    });
    assert.equal(resBadToken.statusCode, 401);
    assert.equal(nextCalled, false);
  });

  it("protectRoute attaches req.user and calls next for valid token", async () => {
    const fakeUser = { _id: "507f1f77bcf86cd799439011", email: "a@b.com", fullName: "Alice" };
    mock.method(User, "findById", () => ({
      select: async () => fakeUser,
    }));

    const token = jwt.sign({ userId: fakeUser._id }, process.env.JWT_SECRET);
    const req = { cookies: { jwt: token } };
    const res = createMockRes();
    let nextCalled = false;

    await protectRoute(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(req.user, fakeUser);
  });

  it("signup validates required fields, email format, and password length", async () => {
    const resMissing = createMockRes();
    await signup({ body: { fullName: "", email: "", password: "" } }, resMissing);
    assert.equal(resMissing.statusCode, 400);
    assert.equal(resMissing.body.message, "All fields are required");

    const resBadEmail = createMockRes();
    await signup({ body: { fullName: "Test", email: "not-an-email", password: "password123" } }, resBadEmail);
    assert.equal(resBadEmail.statusCode, 400);
    assert.equal(resBadEmail.body.message, "Invalid email format");

    const resShortPass = createMockRes();
    await signup({ body: { fullName: "Test", email: "test@example.com", password: "123" } }, resShortPass);
    assert.equal(resShortPass.statusCode, 400);
    assert.equal(resShortPass.body.message, "Password must be at least 6 characters");
  });

  it("signup hashes password and creates user when valid", async () => {
    mock.method(User, "findOne", async () => null);
    mock.method(User.prototype, "save", async function saveMock() {
      return this;
    });

    const req = {
      body: { fullName: "  Jane Doe  ", email: "Jane@Example.COM ", password: "password123" },
    };
    const res = createMockRes();

    await signup(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.fullName, "Jane Doe");
    assert.equal(res.body.email, "jane@example.com");
    assert.ok(res.cookies.jwt?.value);
  });

  it("login validates credentials and returns 200 on success", async () => {
    const resMissing = createMockRes();
    await login({ body: { email: "", password: "" } }, resMissing);
    assert.equal(resMissing.statusCode, 400);

    const hashedPassword = await bcrypt.hash("secret123", 4);
    mock.method(User, "findOne", async () => ({
      _id: "507f1f77bcf86cd799439011",
      fullName: "Jane Doe",
      email: "jane@example.com",
      password: hashedPassword,
      profilePic: "",
    }));

    const resWrong = createMockRes();
    await login({ body: { email: "jane@example.com", password: "wrong" } }, resWrong);
    assert.equal(resWrong.statusCode, 400);
    assert.equal(resWrong.body.message, "Invalid credentials");

    const resOk = createMockRes();
    await login({ body: { email: "JANE@example.com", password: "secret123" } }, resOk);
    assert.equal(resOk.statusCode, 200);
    assert.equal(resOk.body.email, "jane@example.com");
    assert.ok(resOk.cookies.jwt?.value);
  });

  it("logout clears jwt cookie and checkAuth returns req.user", () => {
    const resLogout = createMockRes();
    logout({}, resLogout);
    assert.equal(resLogout.statusCode, 200);
    assert.equal(resLogout.cookies.jwt.options.maxAge, 0);

    const user = { _id: "123", fullName: "Test User" };
    const resCheck = createMockRes();
    checkAuth({ user }, resCheck);
    assert.equal(resCheck.statusCode, 200);
    assert.deepEqual(resCheck.body, user);
  });
});
