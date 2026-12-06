// CU-01: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class ReservarCitaController {
  constructor(reservarCita) {
    this.reservarCita = reservarCita;
  }

  reservar = async (request, response, next) => {
    try {
      response.status(201).json(await this.reservarCita.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };
}
