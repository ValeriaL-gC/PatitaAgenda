// CU-08: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class ConsultarServiciosDisponibilidadController {
  constructor(listarServicios, listarVeterinarios, consultarDisponibilidad) {
    this.listarServicios = listarServicios;
    this.listarVeterinarios = listarVeterinarios;
    this.consultarDisponibilidad = consultarDisponibilidad;
  }

  listServicios = async (request, response, next) => {
    try {
      response.status(200).json(await this.listarServicios.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  veterinarios = async (request, response, next) => {
    try {
      response.status(200).json(await this.listarVeterinarios.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  disponibilidad = async (request, response, next) => {
    try {
      response.status(200).json(await this.consultarDisponibilidad.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };
}
