import { Scenes, session, Telegraf } from "telegraf";
import { iniciarComando } from "./command-manager.js";
import { cargarCrons } from "./cron-manager.js";
import cargaGastosScene from "./scenes/carga-gastos.scene.js";
import testScene from "./scenes/test.scene.js";
import cargaGastoCorriente from "./scenes/carga-g-corriente.scene.js";
import deudaScene from "./scenes/deuda.scene.js";
import fitMaquinasScene from "./scenes/fit_maquinas.scene.js";
import cargarIngreso from "./scenes/ingresos.scene.js";
import { Comando } from "../../database/classes/Comando.js";

export async function iniciarBot(){

    const bot = new Telegraf(process.env.BOT_TOKEN)

    const stage = new Scenes.Stage([cargaGastosScene, testScene, cargaGastoCorriente, deudaScene, fitMaquinasScene, cargarIngreso]);

    bot.use(session()); // Activar soporte de sesión
    bot.use(stage.middleware()); // Activar soporte de escenas

    const comando = new Comando();
    const comandos = await comando.consultarComandosVigentes()

    comandos.forEach(comando => {
        bot.command(comando.PROMPT, iniciarComando)
    });

    bot.command("test", iniciarComando)

    global.G_bot = bot

    await cargarCrons()

    bot.launch()

    console.log("DONE! 🐤\n") 
}