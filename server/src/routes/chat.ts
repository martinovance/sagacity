import { Hono } from "hono";
import { streamChat } from "../controllers/chat.controller";

const chat = new Hono();
chat.post("/stream", streamChat);

export default chat;
