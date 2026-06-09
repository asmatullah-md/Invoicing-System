import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "UltimateCoder ERP & Invoicing SaaS API",
      version: "1.0.0",
      description: "Automated Production API Documentation compiled from active route files.",
      contact: {
        name: "Developer Support",
        email: "mail@ultimatecoder.in",
      },
    },
    servers: [
      {
        url: "http://localhost:5000",
        description: "Local Development Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your valid JWT token to test authorized route operations.",
        },
      },
    },
    paths: {}, // Kept empty! The scanner will dynamically populate this object block
  },
  // ✅ Tell Swagger to automatically parse code blocks inside your routes directory
  apis: ["./backend/routes/*.js", "./routes/*.js"], 
};

const swaggerSpec = swaggerJsdoc(options);
export default swaggerSpec;