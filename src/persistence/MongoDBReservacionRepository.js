export class MongoDBReservacionRepository {
    constructor(db) {
        this.collection = db.collection('reservations');
    }

    async create(reservacion) {
        const doc = {
            _id: reservacion.id,
            duenio_id: reservacion.duenio_id,
            mascota_id: reservacion.mascota_id,
            servicio_id: reservacion.servicio_id,
            veterinario_id: reservacion.veterinario_id,
            inicio_reserva: reservacion.inicio_reserva,
            fin_reserva: reservacion.fin_reserva,
            estado: reservacion.estado,
            fecha_creado: reservacion.fecha_creado ?? new Date(),
        };

        await this.collection.insertOne(doc);

        return this.toReservacion(doc);
    }

    async findAll() {
        const docs = await this.collection
            .find({})
            .sort({ inicio_reserva: 1, _id: 1 })
            .toArray();

        return docs.map((doc) => this.toReservacion(doc));
    }

    // Comprueba si el veterinario seleccionado tiene otra reservación.
    async existeTraslapeVeterinario(veterinario_id, inicio_reserva, fin_reserva) {
        const count = await this.collection.countDocuments({
            veterinario_id,
            estado: { $ne: 'CANCELADA' },
            inicio_reserva: { $lt: fin_reserva },
            fin_reserva: { $gt: inicio_reserva },
        });

        return count > 0;
    }

    // Comprueba si la mascota ya tiene otra reservación en ese horario.
    async existeTraslapeMascota(mascota_id, inicio_reserva, fin_reserva) {
        const count = await this.collection.countDocuments({
            mascota_id,
            estado: { $ne: 'CANCELADA' },
            inicio_reserva: { $lt: fin_reserva },
            fin_reserva: { $gt: inicio_reserva },
        });

        return count > 0;
    }

    toReservacion(doc) {
        return {
            id: doc._id,
            duenio_id: doc.duenio_id,
            mascota_id: doc.mascota_id,
            servicio_id: doc.servicio_id,
            veterinario_id: doc.veterinario_id,
            inicio_reserva: doc.inicio_reserva,
            fin_reserva: doc.fin_reserva,
            estado: doc.estado,
            fecha_creado: doc.fecha_creado,
        };
    }
}
