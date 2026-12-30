import { consultarDatabase } from "../data-base.js"

export class Comando {
    constructor(id = null, prompt = 'null', t_acceso_id = null, es_vigente= null, user_at = null) {
        this.id             = id
        this.prompt         = prompt
        this.t_acceso_id    = t_acceso_id
        this.es_vigente     = es_vigente
        this.user_at        = user_at
    }

    consultarTipoAccesoVigentesPorComando() {
        let query = `SELECT ID, T_ACCESO_ID FROM COMANDO C `;
        query += `WHERE ES_VIGENTE = 1 `;
        query += `AND PROMPT = '${this.prompt}'`;

        return consultarDatabase(query);
    }

    consultarComandosVigentes() {
        let query = `SELECT ID, PROMPT, DESCRIPCION, T_ACCESO_ID, ORDEN, ES_VIGENTE, CREATED_AT, UPDATED_AT, DELETED_AT, USER_AT FROM COMANDO WHERE ES_VIGENTE = 1 `;

        return consultarDatabase(query);
    }

    consultarComandosCronVigentes() {
        let query = `SELECT DISTINCT c.ID, c.PROMPT, c.DESCRIPCION, c.T_ACCESO_ID, c.ORDEN, c.ES_VIGENTE, c.CREATED_AT, c.UPDATED_AT, c.DELETED_AT, c.USER_AT `;          
        query += `FROM AGENDA_CRON ac `;
        query += `INNER JOIN COMANDO c `;
        query += `ON c.ID = ac.COMANDO_ID `;
        query += `WHERE c.ES_VIGENTE = 1 `;
        query += `AND ac.ES_VIGENTE = 1 `;

        return consultarDatabase(query);
    }
}