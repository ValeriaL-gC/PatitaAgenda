import { randomUUID } from 'node:crypto';

export class InvalidReservacionError extends Error {
    constructor(message) {
        super(message);
        this.name = 'InvalidReservacionError';
    }
}

export class CrearReservacionService {
    constructor(reservaciones) {
        this.reservaciones = reservaciones;
    }

    async execute(input) {
        if (typeof input !== 'object' || input === null || Array.isArray(input)) {
            throw new InvalidReservacionError('El cuerpo debe ser un objeto JSON.');
        }

        const allowedFields = new Set([
            'duenio_id',
            'mascota_id',
            'servicio_id',
            'veterinario_id',
            'inicio_reserva',
            'fin_reserva',
        ]);

        const unexpectedField = Object.keys(input).find(
            (field) => !allowedFields.has(field)
        );

        if (unexpectedField) {
            throw new InvalidReservacionError(
                `El campo ${unexpectedField} no está permitido.`
            );
        }

        const duenio_id = this.requiredText(input.duenio_id, 'duenio_id');
        const mascota_id = this.requiredText(input.mascota_id, 'mascota_id');
        const servicio_id = this.requiredText(input.servicio_id, 'servicio_id');
        const veterinario_id = this.requiredText(input.veterinario_id, 'veterinario_id');

        const inicio_reserva = this.validDate(input.inicio_reserva, 'inicio_reserva');
        const fin_reserva = this.validDate(input.fin_reserva, 'fin_reserva');

        if (inicio_reserva >= fin_reserva) {
            throw new InvalidReservacionError(
                'fin_reserva debe ser posterior a inicio_reserva.'
            );
        }

        // Comprobar disponibilidad del veterinario seleccionado.
        const veterinarioOcupado =
            await this.reservaciones.existeTraslapeVeterinario(
                veterinario_id,
                inicio_reserva,
                fin_reserva
            );

        if (veterinarioOcupado) {
            throw new InvalidReservacionError(
                'El veterinario seleccionado no está disponible en ese horario.'
            );
        }

        // Comprobar disponibilidad de la mascota.
        const mascotaOcupada =
            await this.reservaciones.existeTraslapeMascota(
                mascota_id,
                inicio_reserva,
                fin_reserva
            );

        if (mascotaOcupada) {
            throw new InvalidReservacionError(
                'La mascota ya tiene una reservación en ese horario.'
            );
        }

        return this.reservaciones.create({
            id: randomUUID(),
            duenio_id,
            mascota_id,
            servicio_id,
            veterinario_id,
            inicio_reserva,
            fin_reserva,
            estado: 'CONFIRMADA',
            fecha_creado: new Date(),
        });
    }

    requiredText(value, field) {
        if (typeof value !== 'string' || value.trim().length === 0) {
            throw new InvalidReservacionError(
                `${field} es obligatorio y debe ser texto.`
            );
        }

        const normalized = value.trim();

        if (normalized.length > 160) {
            throw new InvalidReservacionError(
                `${field} no puede superar 160 caracteres.`
            );
        }

        return normalized;
    }

    validDate(value, field) {
        const isoDateTime =
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

        if (typeof value !== 'string' || !isoDateTime.test(value)) {
            throw new InvalidReservacionError(
                `${field} debe ser una fecha ISO válida.`
            );
        }

        const parsed = new Date(value);

        if (Number.isNaN(parsed.getTime())) {
            throw new InvalidReservacionError(
                `${field} debe ser una fecha ISO válida.`
            );
        }

        return parsed;
    }
}
