import { Router } from 'express';

export function createReservacionRoutes(controller) {
    const router = Router();

    router.get('/reservaciones', (request, response, next) => {
        void controller.list(request, response, next);
    });

    router.post('/reservaciones', (request, response, next) => {
        void controller.create(request, response, next);
    });

    return router;
}
