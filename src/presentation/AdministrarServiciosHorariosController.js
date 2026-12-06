// CU-04: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class AdministrarServiciosHorariosController {
  constructor(listarHorarios, crearHorario, actualizarHorario, crearServicio, actualizarServicio) {
    this.listarHorarios = listarHorarios;
    this.crearHorario = crearHorario;
    this.actualizarHorario = actualizarHorario;
    this.crearServicio = crearServicio;
    this.actualizarServicio = actualizarServicio;
  }

  listHorarios = async (request, response, next) => {
    try {
      response.status(200).json(await this.listarHorarios.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  createHorario = async (request, response, next) => {
    try {
      response.status(201).json(await this.crearHorario.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  updateHorario = async (request, response, next) => {
    try {
      response.status(200).json(await this.actualizarHorario.execute(request.usuario, request.datos, request.id));
    } catch (error) {
      next(error);
    }
  };

  createServicio = async (request, response, next) => {
    try {
      response.status(201).json(await this.crearServicio.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  updateServicio = async (request, response, next) => {
    try {
      response.status(200).json(await this.actualizarServicio.execute(request.usuario, request.datos, request.id));
    } catch (error) {
      next(error);
    }
  };
}
