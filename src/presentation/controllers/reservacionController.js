import { InvalidReservacionError } from '../../application/CrearReservacionService.js';

export class ReservacionController {
    constructor(crearReservacion, listarReservaciones) {
        this.crearReservacion = crearReservacion;
        this.listarReservaciones = listarReservaciones;
    }

    create = async (request, response, next) => {
        try {
        const reservacion = await this.crearReservacion.execute(request.body ?? {});
        response.status(201).json({ data: reservacion });
        } catch (error) {
        if (error instanceof InvalidReservacionError) {
            response.status(400).json({ error: error.message });
            return;
        }
        next(error);
        }
    };

    list = async (_request, response, next) => {
        try {
        const reservaciones = await this.listarReservaciones.execute();
        response.status(200).json({ data: reservaciones });
        } catch (error) {
        next(error);
        }
    };
}
