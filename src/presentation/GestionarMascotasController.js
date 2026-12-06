// CU-07: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class GestionarMascotasController {
  constructor(registrarMascota, listarMascotas) {
    this.registrarMascota = registrarMascota;
    this.listarMascotas = listarMascotas;
  }

  create = async (request, response, next) => {
    try {
      response.status(201).json(await this.registrarMascota.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  list = async (request, response, next) => {
    try {
      response.status(200).json(await this.listarMascotas.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };
}
