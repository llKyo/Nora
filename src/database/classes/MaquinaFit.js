import { consultarDatabase } from "../data-base.js";


export class MaquinaFit {

    constructor(id = null, nombre = null, vigente = null, tipo = null, apodo = null, grupo_muscular = null,  user_at = null) {
        this.id             = id;
        this.nombre         = nombre;
        this.vigente        = vigente;
        this.tipo           = tipo;
        this.apodo          = apodo;
        this.grupo_muscular = grupo_muscular;
        this.user_at        = user_at;
    }

    consultarPorGrupoMuscular(){

        const grupo_muscular = this.grupo_muscular ?  "'" + this.grupo_muscular   + "'" : "NULL"


        let query = `SELECT * from maquina_fit mf WHERE grupo_muscular = ${grupo_muscular} ORDER BY nombre`

        return consultarDatabase(query, 3)
    }
}