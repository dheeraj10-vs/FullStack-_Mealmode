const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const authController = require("../controllers/authController");

const makeResponse = (result) => {
  result.statusCode = 200;
  return {
    status(code) {
      result.statusCode = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
};

const registration = {
  name: "Auth Test",
  email: "auth-test@example.com",
  password: "TestPassword123!",
  age: 22,
  gender: "male",
  weight: 70,
  height: 175,
  activityLevel: "moderate",
  fitnessGoal: "Maintain",
  foodPreference: "Both",
  allergies: [],
};

test("password save middleware uses the Mongoose async contract", async () => {
  const saveHooks = User.schema.s.hooks._pres.get("save");
  const hashPassword = saveHooks.find((hook) => hook.fn.name === "hashPassword");

  assert.ok(hashPassword);
  assert.equal(hashPassword.fn.length, 0);
  assert.equal(hashPassword.fn.constructor.name, "AsyncFunction");

  const user = new User({
    ...registration,
    bmr: 1,
    tdee: 1,
    dailyCalorieTarget: 1,
    dailyProteinTarget: 1,
    dailyCarbsTarget: 1,
    dailyFatsTarget: 1,
  });
  const plainPassword = user.password;

  await hashPassword.fn.call(user);

  assert.notEqual(user.password, plainPassword);
  assert.equal(await bcrypt.compare(plainPassword, user.password), true);
});

test("registration creates a user and returns a JWT", async () => {
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "auth-test-secret-that-is-at-least-32-characters";

  const createdUser = {
    _id: "507f1f77bcf86cd799439011",
    ...registration,
    bmr: 1,
    tdee: 1,
    dailyCalorieTarget: 1,
    dailyProteinTarget: 1,
    dailyCarbsTarget: 1,
    dailyFatsTarget: 1,
  };

  try {
    User.findOne = async () => null;
    User.create = async () => createdUser;

    const result = {};
    let forwardedError;
    await authController.registerUser(
      { body: registration },
      makeResponse(result),
      (error) => {
        forwardedError = error;
      }
    );

    assert.equal(forwardedError, undefined, forwardedError?.stack);
    assert.equal(result.statusCode, 201);
    assert.equal(jwt.verify(result.body.token, process.env.JWT_SECRET).id, createdUser._id);
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("login compares the password and returns a JWT", async () => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "auth-test-secret-that-is-at-least-32-characters";

  const user = {
    _id: "507f1f77bcf86cd799439011",
    ...registration,
    bmr: 1,
    tdee: 1,
    dailyCalorieTarget: 1,
    dailyProteinTarget: 1,
    dailyCarbsTarget: 1,
    dailyFatsTarget: 1,
    matchPassword: async (password) => password === registration.password,
  };

  try {
    User.findOne = async () => user;

    const result = {};
    let forwardedError;
    await authController.loginUser(
      { body: { email: registration.email, password: registration.password } },
      makeResponse(result),
      (error) => {
        forwardedError = error;
      }
    );

    assert.equal(forwardedError, undefined, forwardedError?.stack);
    assert.equal(result.statusCode, 200);
    assert.equal(jwt.verify(result.body.token, process.env.JWT_SECRET).id, user._id);
  } finally {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
