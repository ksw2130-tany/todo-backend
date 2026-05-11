const { ObjectId } = require("mongodb");

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let rawBody = "";

    req.on("data", (chunk) => {
      rawBody += chunk;
    });

    req.on("end", () => {
      try {
        const body = rawBody ? JSON.parse(rawBody) : {};
        resolve(body);
      } catch (error) {
        reject(new Error("잘못된 JSON 형식입니다."));
      }
    });

    req.on("error", reject);
  });
}

function createTodoRouter(todosCollection) {
  return async function todoRouter(req, res) {
    const todoIdMatch = req.url.match(/^\/todos\/([a-fA-F0-9]{24})$/);
    if (req.method === "DELETE" && todoIdMatch) {
      try {
        const todoId = new ObjectId(todoIdMatch[1]);
        const result = await todosCollection.deleteOne({ _id: todoId });

        if (result.deletedCount === 0) {
          res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ message: "해당 할일을 찾을 수 없습니다." }));
          return true;
        }

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "할일 삭제 완료" }));
        return true;
      } catch (error) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: error.message }));
        return true;
      }
    }

    if (req.method === "PATCH" && todoIdMatch) {
      try {
        const body = await readJsonBody(req);
        const title = typeof body.title === "string" ? body.title.trim() : "";

        if (!title) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ message: "수정할 title 값을 입력해 주세요." }));
          return true;
        }

        const todoId = new ObjectId(todoIdMatch[1]);
        const result = await todosCollection.updateOne(
          { _id: todoId },
          { $set: { title } }
        );

        if (result.matchedCount === 0) {
          res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ message: "해당 할일을 찾을 수 없습니다." }));
          return true;
        }

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "할일 수정 완료" }));
        return true;
      } catch (error) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: error.message }));
        return true;
      }
    }

    if (req.method === "GET" && req.url === "/todos") {
      try {
        const todos = await todosCollection
          .find({})
          .sort({ createdAt: -1 })
          .toArray();

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ items: todos }));
        return true;
      } catch (error) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "할일 조회 중 오류가 발생했습니다." }));
        return true;
      }
    }

    if (req.method !== "POST" || req.url !== "/todos") {
      return false;
    }

    try {
      const body = await readJsonBody(req);
      const title = typeof body.title === "string" ? body.title.trim() : "";

      if (!title) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "title 값을 입력해 주세요." }));
        return true;
      }

      const todo = {
        title,
        createdAt: new Date(),
      };

      const result = await todosCollection.insertOne(todo);

      res.writeHead(201, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          message: "할일 저장 완료",
          id: result.insertedId,
        })
      );
      return true;
    } catch (error) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ message: error.message }));
      return true;
    }
  };
}

module.exports = createTodoRouter;
