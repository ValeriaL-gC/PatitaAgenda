// CU-03: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class GestionarAgendaController {
  constructor(listarCitas, atenderCita) {
    this.listarCitas = listarCitas;
    this.atenderCita = atenderCita;
  }

  list = async (request, response, next) => {
    try {
      response.status(200).json(await this.listarCitas.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  atender = async (request, response, next) => {
    try {
      response.status(200).json(await this.atenderCita.execute(request.usuario, request.datos, request.id));
    } catch (error) {
      next(error);
    }
  };
}
