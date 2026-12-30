/**
 * Filtros anti-robots de los formularios de la portada (`/api/lead`).
 *
 * POR QUÉ EXISTE (30-12-2026): un robot metió 13 leads falsos en la lista de
 * artículos (15, 29 y 30 de dic). Llenaba bien los campos, iba lento y usaba
 * una IP distinta cada vez, así que pasaba el honeypot, el tiempo mínimo y el
 * límite por IP. Sus "nombres" eran palabras de relleno en latín (dolor,
 * perspiciatis, animus...) y los correos, de gente que no se registró: cada
 * uno recibía nuestra bienvenida, lo que daña la reputación del remitente.
 *
 * Dos capas, de la más fuerte a la más simple:
 *   1. Vercel BotID: un reto invisible que el navegador resuelve solo. El
 *      script se carga en BaseLayout y protege `POST /api/lead`.
 *   2. Nombre de relleno: todo en minúsculas y hecho solo de palabras del
 *      "lorem ipsum". Una persona llamada "Nam" escribe "Nam", no "nam".
 */
import { checkBotId } from "botid/server";

/**
 * ¿BotID dice que esta petición la hizo un robot?
 *
 * Si BotID falla (caída, sin token de Vercel), deja pasar: perder un lead real
 * cuesta más que dejar entrar un spam, y las otras capas siguen ahí.
 * En local (`astro dev`) BotID siempre responde "humano".
 */
export async function esRobot(request: Request): Promise<boolean> {
  try {
    const { isBot } = await checkBotId({
      advancedOptions: { headers: Object.fromEntries(request.headers) },
    });
    return isBot;
  } catch (error) {
    console.error("[antispam] BotID no respondió, se deja pasar:", error);
    return false;
  }
}

/* Palabras del texto de relleno "lorem ipsum" (el clásico y el de Cicerón que
   usan los generadores) y las que ya usó el robot. Se comparan sin acentos. */
const LOREM = new Set(
  `a ab abscondit absconditus accusamus accusantium ad adipisci adipiscing aliqua aliquam aliquid aliquip amet
  animi animus anim aperiam architecto asperiores aspernatur assumenda at atque aut aute autem beatae blanditiis
  calcar caecus cillum commodi commodo consectetur consequatur consequuntur consequat corporis corrupti culpa
  cum cupidatat cupiditate debitis delectus deleniti deserunt dicta dignissimos distinctio do dolor dolore
  dolorem doloremque dolores doloribus dolorum ducimus duis ea eaque earum eius eiusmod eligendi elit enim eos
  eossunt error esse est et eu eum eveniet ex excepteur excepturi exercitation exercitationem expedita
  explicabo facere facilis fuga fugiat fugit harum hic id illo illum impedit in incididunt incidunt inventore
  ipsa ipsam ipsum irure iste itaque iure iusto labore laboriosam laboris laborum laudantium libero lorem
  magna magnam maiores maxime minim minima minus modi molestiae molestias mollit mollitia nam natus
  necessitatibus nemo neque nesciunt nihil nisi nobis non nostrud nostrum nulla numquam obcaecati occaecat
  odio odit officia officiis omnis optio pariatur perferendis perspiciatis placeat porro possimus praesentium
  proident provident quae quaerat quam quas quasi qui quia quibusdam quidem quis quisquam quo quod quos
  ratione recusandae reiciendis rem repellat repellendus reprehenderit repudiandae rerum saepe sapiente sed
  sequi similique sint sit soluta sunt suscipit tempora tempore temporibus tempor tenetur totam ullam ullamco
  umerus unde ut valetudo vel velit veniam venio veritatis vero vitae volutabrum voluptas voluptate
  voluptatem voluptates voluptatibus voluptatum`.split(/\s+/).filter(Boolean),
);

/** ¿El nombre es texto de relleno de un generador, no de una persona? */
export function esNombreDeRelleno(nombre: string): boolean {
  const limpio = nombre.trim();
  if (!limpio || limpio !== limpio.toLowerCase()) return false;
  const palabras = limpio
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[\s.,-]+/)
    .filter(Boolean);
  return palabras.length > 0 && palabras.every((p) => LOREM.has(p));
}
