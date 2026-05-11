require("dotenv").config({ quiet: true });

const http = require("http");
const { MongoClient } = require("mongodb");
const todoSchema = require("./model/todoSchema");
const createTodoRouter = require("./routers/todoRouter");

const PORT = process.env.PORT  ||  5000;
const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = "todo_app";
const COLLECTION_NAME = "todos";

let todosCollection;
let todoRouter;

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

const server = http.createServer((req, res) => {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (todoRouter) {
    todoRouter(req, res).then((handled) => {
      if (!handled) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "Todo API is ready." }));
      }
    });
    return;
  }

  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ message: "Todo API is ready." }));
});

async function ensureTodosCollection(db) {
  try {
    await db.createCollection(COLLECTION_NAME, { validator: todoSchema });
    console.log("todos 컬렉션 생성 완료");
  } catch (error) {
    if (error.codeName === "NamespaceExists") {
      await db.command({
        collMod: COLLECTION_NAME,
        validator: todoSchema,
      });
      console.log("todos 컬렉션 검증 규칙 업데이트 완료");
    } else {
      throw error;
    }
  }

  await db.collection(COLLECTION_NAME).createIndex({ createdAt: -1 });
}

async function startServer() {
  if (!MONGO_URI) {
    console.error("MONGO_URI 환경변수가 설정되지 않았습니다. .env 파일을 확인해주세요.");
    process.exit(1);
  }

  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    console.log("연결 성공");
    const db = client.db(DB_NAME);
    await ensureTodosCollection(db);
    todosCollection = db.collection(COLLECTION_NAME);
    todoRouter = createTodoRouter(todosCollection);

    server.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("MongoDB 연결 실패:", error.message);
    process.exit(1);
  }
}

startServer();
