const todoSchema = {
  $jsonSchema: {
    bsonType: "object",
    required: ["title", "createdAt"],
    properties: {
      title: { bsonType: "string", minLength: 1, description: "할일 제목" },
      createdAt: { bsonType: "date", description: "생성 시간" },
    },
  },
};

module.exports = todoSchema;
