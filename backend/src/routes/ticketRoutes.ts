import express from "express";
import isAuth from "../middleware/isAuth";

import * as TicketController from "../controllers/TicketController";

const ticketRoutes = express.Router();

// Log de depuração para listar todas as rotas registradas
console.log('Rotas registradas em ticketRoutes:');
ticketRoutes.stack.forEach(r => {
  if (r.route && r.route.path) {
    console.log(r.route.stack[0].method.toUpperCase(), r.route.path);
  }
});

ticketRoutes.post('/tickets/:ticketId/close-without-farewell', isAuth, TicketController.closeWithoutFarewell);

ticketRoutes.post('/tickets/:ticketId/resolve', isAuth, TicketController.resolveTicket);

ticketRoutes.get("/tickets", isAuth, TicketController.index);

ticketRoutes.get("/tickets/:ticketId", isAuth, TicketController.show);

ticketRoutes.post("/tickets", isAuth, TicketController.store);

ticketRoutes.put("/tickets/:ticketId", isAuth, TicketController.update);

ticketRoutes.delete("/tickets/:ticketId", isAuth, TicketController.remove);

ticketRoutes.get(
  "/tickets/:ticketId/logs",
  isAuth,
  TicketController.showLogsTicket
);

export default ticketRoutes;
