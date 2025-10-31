import z from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { HTTPException } from "hono/http-exception";
import { getAuthUser } from "@/lib/hono/hono-middlware";
// prisma disabled for JSON fallback
// import prisma from "@/lib/prisma";
import {
  createNoteJson,
  deleteNoteJson,
  getNoteJson,
  listNotesJson,
  updateNoteJson,
} from "@/lib/jsondb";

const noteSchema = z.object({
  title: z.string().min(1),
  content: z.string(),
});

const noteIdSchema = z.object({
  id: z.string().min(1, "Note ID is required"),
});

const noteUpdateSchema = noteSchema.partial();

export const noteRoute = new Hono()
  .post("/create", zValidator("json", noteSchema), getAuthUser, async (c) => {
    try {
      const user = c.get("user");
      const { title, content } = c.req.valid("json");

      const note = createNoteJson({
        id: crypto.randomUUID(),
        title,
        content,
        userId: user.id,
      });
      return c.json({
        success: true,
        data: note,
      });
    } catch (error) {
      console.log(error);
      throw new HTTPException(500, { message: "Failed to create note" });
    }
  })
  .patch(
    "/update/:id",
    zValidator("param", noteIdSchema),
    zValidator("json", noteUpdateSchema),
    getAuthUser,
    async (c) => {
      try {
        const user = c.get("user");
        const { id } = c.req.valid("param");
        const body = c.req.valid("json");

        const existingNote = getNoteJson(id, user.id);

        if (!existingNote) {
          throw new HTTPException(404, { message: "Note not found" });
        }

        const updatedNote = updateNoteJson(id, user.id, {
          title: body.title,
          content: body.content,
        });
        if (!updatedNote) throw new HTTPException(404, { message: "Note not found" });
        return c.json({
          success: true,
          data: updatedNote,
        });
      } catch (error) {
        if (error instanceof HTTPException) {
          throw error;
        }
        throw new HTTPException(500, { message: "Internal server error" });
      }
    }
  )
  .delete(
    "/delete/:id",
    zValidator("param", noteIdSchema),
    getAuthUser,
    async (c) => {
      try {
        const user = c.get("user");
        const { id } = c.req.valid("param");

        const existingNote = getNoteJson(id, user.id);

        if (!existingNote) {
          throw new HTTPException(404, { message: "Note not found" });
        }

        deleteNoteJson(id, user.id);
        return c.json({
          success: true,
          message: "Note deleted successfully",
        });
      } catch (error) {
        if (error instanceof HTTPException) {
          throw error;
        }
        throw new HTTPException(500, { message: "Internal server error" });
      }
    }
  )
  .get("/all", getAuthUser, async (c) => {
    try {
      const user = c.get("user");
      const query = c.req.query();

      const page = query.page ? parseInt(query.page, 10) : 1;
      const limit = query.limit ? parseInt(query.limit, 10) : 20;

      const skip = (page - 1) * limit;

      const { notes, total } = listNotesJson(user.id, skip, limit);

      const totalPages = Math.ceil(total / limit);

      return c.json({
        success: true,
        data: notes,
        pagination: {
          total,
          page,
          limit,
          totalPages,
          skip,
        },
      });
    } catch (error) {
      console.log(error);
      throw new HTTPException(500, { message: "Internal server error" });
    }
  })
  .get("/:id", zValidator("param", noteIdSchema), getAuthUser, async (c) => {
    try {
      const user = c.get("user");
      const { id } = c.req.valid("param");

      const note = getNoteJson(id, user.id);
      if (!note) throw new HTTPException(404, { message: "Note not found" });
      return c.json({
        success: true,
        data: note,
      });
    } catch (error) {
      if (error instanceof HTTPException) {
        throw error;
      }
      throw new HTTPException(500, { message: "Internal server error" });
    }
  });
