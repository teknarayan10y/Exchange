import { describe, it, mock, afterEach } from "node:test";
import assert from "node:assert/strict";

import User from "../src/models/user.model.js";
import Message from "../src/models/message.model.js";
import { getMessages, sendMessage } from "../src/controllers/message.controller.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("Message controllers", () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it("getMessages rejects invalid user ID and returns sorted history for valid ID", async () => {
    const resInvalid = createMockRes();
    await getMessages(
      { params: { id: "not-an-object-id" }, user: { _id: "507f1f77bcf86cd799439011" } },
      resInvalid
    );
    assert.equal(resInvalid.statusCode, 400);
    assert.equal(resInvalid.body.message, "Invalid user ID");

    const sampleMessages = [{ text: "Hi" }, { text: "Hello" }];
    mock.method(Message, "find", () => ({
      sort: async () => sampleMessages,
    }));

    const resValid = createMockRes();
    await getMessages(
      {
        params: { id: "507f1f77bcf86cd799439012" },
        user: { _id: "507f1f77bcf86cd799439011" },
      },
      resValid
    );
    assert.equal(resValid.statusCode, 200);
    assert.deepEqual(resValid.body, sampleMessages);
  });

  it("sendMessage validates receiver ID, non-empty payload, and existing recipient", async () => {
    const resInvalidId = createMockRes();
    await sendMessage(
      {
        params: { id: "bad-id" },
        body: { text: "Hello" },
        user: { _id: "507f1f77bcf86cd799439011" },
      },
      resInvalidId
    );
    assert.equal(resInvalidId.statusCode, 400);
    assert.equal(resInvalidId.body.message, "Invalid receiver ID");

    const resEmpty = createMockRes();
    await sendMessage(
      {
        params: { id: "507f1f77bcf86cd799439012" },
        body: { text: "   ", image: null },
        user: { _id: "507f1f77bcf86cd799439011" },
      },
      resEmpty
    );
    assert.equal(resEmpty.statusCode, 400);
    assert.equal(resEmpty.body.message, "Message text or image is required");

    mock.method(User, "exists", async () => null);
    const resNotFound = createMockRes();
    await sendMessage(
      {
        params: { id: "507f1f77bcf86cd799439012" },
        body: { text: "Hello" },
        user: { _id: "507f1f77bcf86cd799439011" },
      },
      resNotFound
    );
    assert.equal(resNotFound.statusCode, 404);
    assert.equal(resNotFound.body.message, "Recipient user not found");
  });

  it("sendMessage saves trimmed message and returns 201", async () => {
    mock.method(User, "exists", async () => ({ _id: "507f1f77bcf86cd799439012" }));
    mock.method(Message.prototype, "save", async function saveMock() {
      return this;
    });

    const res = createMockRes();
    await sendMessage(
      {
        params: { id: "507f1f77bcf86cd799439012" },
        body: { text: "  Hello World!  " },
        user: { _id: "507f1f77bcf86cd799439011" },
      },
      res
    );

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.text, "Hello World!");
    assert.equal(String(res.body.receiverId), "507f1f77bcf86cd799439012");
  });
});
