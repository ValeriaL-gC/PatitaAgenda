export class listarReservacionesService {
    constructor(reservaciones) {
        this.reservaciones = reservaciones;
    }

    execute() {
        return this.reservaciones.findAll();
    }
}
