//Imports
import express, { type Express } from "express";
import mongoose from "mongoose";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import "dotenv/config";
import User from "./models/user";

//Main variables
const server: Express = express();
const port: number = 3000;
const { MONGO_URI, JWT_SECRET } = process.env;

//Middleware
server.use(express.urlencoded({ extended: true }));
server.use(express.json());
server.use(cors());

//If either strings are not found in .env throw an error
if (!MONGO_URI || !JWT_SECRET) {
  throw new Error("Mongo URI or JWT secret is not found in .env");
}

//Connect toDB and start server
mongoose
  .connect(MONGO_URI)
  .then(() =>
    server.listen(port, () =>
      console.log(`Connect to DB\nis listening on ${port}`),
    ),
  )
  .catch((error) => console.log(error));

//Routes
//Root route wll redirect to /user
server.get("/", (request, response) => {
  response.redirect("/users");
});

//Get users route
server.get("/Users", async (request, response) => {
  try {
    const users = await User.find();
    response.status(200).send(users);
  } catch (error) {
    console.log(error);
    response.status(500).send(error);
  }
});

//POST register route to create new users
server.post("/register", async (request, response) => {
  const { username, password } = request.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();
    response.status(200).send({ message: `User ${username} is created` });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      return response.status(409).json({ message: "username already exists" });
    }
    // Log unexpected failures on the server and send a generic message to the client.
    console.error(error);
    return response.status(500).json({
      message: "Unable to register. Please try again.",
    });
  }
});

//POST Login route to authonticate users by finding their username
//then comparing their hash password with the password they entered to login
server.post("/login", async (request, response) => {
  const { username, password } = request.body;
  try {
    //first we check if the username exists on the DB
    const loginUser = await User.findOne({ username });
    if (!loginUser) {
      return response
        .status(400)
        .send({ message: "Incorrect username or password" });
    }
    //if the user exists, check if the password matches the password on DB
    const matchPassword = await bcrypt.compare(password, loginUser.password);
    if (!matchPassword) {
      return response
        .status(400)
        .send({ message: "Incorrect username or password" });
    }
    //User is authenticated, create a unique jwt token to confirm the authenticity of the user
    const jwtToken = jwt.sign({ id: loginUser._id, username }, JWT_SECRET, {
      expiresIn: "1h",
    });
    return response
      .status(200)
      .send({ message: "User is Authenticated", token: jwtToken });
  } catch (error) {
    console.log(error);
    response.status(500).send(error);
  }
});
