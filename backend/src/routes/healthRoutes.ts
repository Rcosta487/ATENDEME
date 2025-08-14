import { Router } from "express";
import { healthCheck, databaseHealth, testConnection } from "../controllers/HealthController";

const healthRoutes = Router();

// Endpoint principal de saúde
healthRoutes.get("/", healthCheck);

// Endpoint específico para saúde do banco de dados
healthRoutes.get("/database", databaseHealth);

// Endpoint para testar conexão com o banco
healthRoutes.get("/database/test", testConnection);

export default healthRoutes; 