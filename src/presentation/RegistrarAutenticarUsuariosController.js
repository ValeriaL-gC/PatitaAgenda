// CU-06: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class RegistrarAutenticarUsuariosController {
  constructor(registrarCliente, iniciarSesion) {
    this.registrarCliente = registrarCliente;
    this.iniciarSesion = iniciarSesion;
  }

  registro = async (request, response, next) => {
    try {
      response.status(201).json(await this.registrarCliente.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };

  login = async (request, response, next) => {
    try {
      response.status(200).json(await this.iniciarSesion.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };
}
