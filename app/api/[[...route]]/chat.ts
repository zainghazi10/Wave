/* eslint-disable @typescript-eslint/no-explicit-any */
import { Hono } from "hono";
import { z } from "zod";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  UIMessagePart,
  type UIMessage,
} from "ai";
import { ChatModel, DEVELOPMENT_CHAT_MODEL } from "@/lib/ai/models";
import { zValidator } from "@hono/zod-validator";
import { getAuthUser } from "@/lib/hono/hono-middlware";
// prisma disabled for chat JSON fallback
// import prisma from "@/lib/prisma";
import {
  appendManyMessages,
  appendMessage,
  getChatWithMessages,
  getChatsByUser,
  upsertChat,
} from "@/lib/jsondb";
// import { checkGenerationLimit, generateTitleForUserMessage } from "@/app/actions/action";
import { isProduction, myProvider } from "@/lib/ai/providers";
import { generateUUID } from "@/lib/utils";
import { HTTPException } from "hono/http-exception";
// import { createNote } from "@/lib/ai/tools/create-note";
// import { searchNote } from "@/lib/ai/tools/search-note";
import { webSearch } from "@/lib/ai/tools/web-search";
import { extractWebUrl } from "@/lib/ai/tools/extract-url";
import { getSystemPrompt } from "@/lib/ai/prompt";

const chatSchema = z.object({
  id: z.string().min(1),
  message: z.custom<UIMessage>(),
  selectedModelId: z.string() as z.ZodType<ChatModel["id"]>,
  selectedToolName: z.string().nullable(),
});
const chatIdSchema = z.object({
  id: z.string().min(1),
});

export const chatRoute = new Hono()
  .post("/", zValidator("json", chatSchema), getAuthUser, async (c) => {
    try {
      const user = c.get("user");
      const { id, message, selectedModelId, selectedToolName } =
        c.req.valid("json");

      // generation limits disabled in JSON fallback mode

      let chat = getChatWithMessages(id, user.id).chat;
      if (!chat) {
        const firstTextPart = Array.isArray(message.parts)
          ? (message.parts as any[]).find((p: any) => p?.type === "text")
          : undefined;
        const rawTitle: string = (firstTextPart?.text || "New Chat").slice(0, 60);
        const title = rawTitle.trim().length ? rawTitle : "New Chat";
        chat = upsertChat({ id, userId: user.id, title });
      }

      const { messages: messagesFromDB } = getChatWithMessages(id, user.id);
      const mapUIMessages: UIMessage[] = messagesFromDB
        .slice()
        .reverse()
        .map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant" | "system",
          parts: m.parts as UIMessagePart<any, any>[],
          metadata: { createdAt: new Date(m.createdAt) },
        }));
      const newUIMessages = [...mapUIMessages, message];

      const modelMessages = convertToModelMessages(newUIMessages);

      appendMessage({
        id: message.id,
        chatId: id,
        role: "user",
        parts: JSON.parse(JSON.stringify(message.parts)),
      });

      const modelProvider = isProduction
        ? myProvider.languageModel(selectedModelId)
        : myProvider.languageModel(DEVELOPMENT_CHAT_MODEL);

      //const modelProvider = myProvider.languageModel(selectedModelId)

      const result = streamText({
        model: modelProvider,
        system: getSystemPrompt(selectedToolName),
        messages: modelMessages,
        stopWhen: stepCountIs(5),
        tools: {
          webSearch: webSearch(),
          extractWebUrl: extractWebUrl(),
        },
        toolChoice: "auto",
        onError: (error) => {
          console.log("Streaming error", error);
        },
      });

      return result.toUIMessageStreamResponse({
        sendSources: true,
        generateMessageId: () => generateUUID(),
        //originalMessages: newUIMessages,
        onFinish: async ({ messages, responseMessage }) => {
          console.log("complete message", responseMessage);
          try {
            appendManyMessages(
              messages.map((m) => ({
                id: m.id || generateUUID(),
                chatId: id,
                role: m.role as "user" | "assistant" | "system",
                parts: JSON.parse(JSON.stringify(m.parts)),
              }))
            );
          } catch (error) {
            console.log("error", error);
          }
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) {
        throw error;
      }
      throw new HTTPException(500, { message: "Internal server error" });
    }
  })
  .get("/", getAuthUser, async (c) => {
    try {
      const user = c.get("user");
      const chats = getChatsByUser(user.id);
      return c.json({
        success: true,
        data: chats,
      });
    } catch (error) {
      console.log(error, "Failed to fetch chats");
      throw new HTTPException(500, { message: "Internal Server error" });
    }
  })
  .get("/:id", zValidator("param", chatIdSchema), getAuthUser, async (c) => {
    try {
      const user = c.get("user");
      const { id } = c.req.valid("param");

      const { chat, messages } = getChatWithMessages(id, user.id);

      if (!chat) {
        return c.json({ success: true, data: {} });
      }

      const uiMessages: UIMessage[] = messages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant" | "system",
        parts: m.parts as UIMessagePart<any, any>[],
        metadata: { createdAt: new Date(m.createdAt) },
      }));

      const chatWithMsg = { ...chat, messages: uiMessages } as any;

      return c.json({
        success: true,
        data: chatWithMsg,
      });
    } catch (error) {
      console.log(error, "Failed to fetch chat");
      throw new HTTPException(500, { message: "Internal Server error" });
    }
  });
