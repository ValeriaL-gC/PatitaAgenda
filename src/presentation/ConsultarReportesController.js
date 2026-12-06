// CU-05: recibe la solicitud HTTP, llama al caso de uso y responde con el código correspondiente.
export class ConsultarReportesController {
  constructor(generarReporte) {
    this.generarReporte = generarReporte;
  }

  generar = async (request, response, next) => {
    try {
      response.status(200).json(await this.generarReporte.execute(request.usuario, request.datos));
    } catch (error) {
      next(error);
    }
  };
}
