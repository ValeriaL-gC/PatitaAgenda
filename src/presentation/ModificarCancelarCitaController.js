// CU-02: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class ModificarCancelarCitaController {
  constructor(modificarCita, cancelarCita) {
    this.modificarCita = modificarCita;
    this.cancelarCita = cancelarCita;
  }

  modificar = async (request, response, next) => {
    try {
      response.status(200).json(await this.modificarCita.execute(request.usuario, request.datos, request.id));
    } catch (error) {
      next(error);
    }
  };

  cancelar = async (request, response, next) => {
    try {
      response.status(200).json(await this.cancelarCita.execute(request.usuario, request.datos, request.id));
    } catch (error) {
      next(error);
    }
  };
}
