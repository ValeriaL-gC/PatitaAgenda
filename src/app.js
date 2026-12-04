import express from 'express';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CrearReservacionService } from './application/CrearReservacionService.js';
import { ListarReservacionesService } from './application/ListarReservacionesService.js';
import { MongoDBReservacionRepository } from './persistence/MongoDBReservacionRepository.js';
import { ReservacionController } from './presentation/controllers/reservacionController.js';
import { createReservacionRoutes } from './presentation/routes/reservacionRoutes.js';

export function createApp(db) {
    const app = express();
    const repository = new MongoDBReservacionRepository(db);
    const service = new CrearReservacionService(repository);
    const listService = new ListarReservacionesService(repository);
    const controller = new ReservacionController(service, listService);

    app.use(express.json());
    app.get('/health', (_request, response) => response.status(200).json({ status: 'ok' }));
    app.get('/openapi.yaml', (_request, response, next) => {
        try {
        const document = readFileSync(resolve(process.cwd(), 'docs', 'openapi.yaml'), 'utf8');
        response.type('application/yaml').send(document);
        } catch (error) {
        next(error);
        }
    });
    app.use('/api', createReservacionRoutes(controller));

    app.use((error, _request, response, _next) => {
        console.error('Error no controlado en la solicitud:', error);
        response.status(500).json({ error: 'Ocurrió un error interno.' });
    });

    return app;
}
