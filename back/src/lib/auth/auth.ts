import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { Forbidden, Unauthorized } from "bradb";
import { env } from "../../env";
import { TokenUser, UserRole } from "../../modules/user/user.validator";

// El rol viaja en el token para que cada request sepa qué vista le
// corresponde sin otra consulta a la base. Un cambio de rol pide volver a
// ingresar.
export const signToken = ({ id, role }: TokenUser): string =>
    jwt.sign({ id, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] });

// `jwt.verify` tira ante un token vencido/mal firmado: hay que traducirlo a
// 401 acá, si no `handleErrors` lo vería como un error interno (500).
const verifyToken = (token: string): TokenUser => {
    try {
        const { id, role } = jwt.verify(token, env.JWT_SECRET) as TokenUser;
        return { id, role };
    } catch {
        throw new Unauthorized("Token inválido o vencido");
    }
};

const bearerToken = (header: string | undefined): string | undefined => {
    const [scheme, token] = header?.split(" ") ?? [];
    return scheme === "Bearer" ? token : undefined;
};

export const auth: RequestHandler = (req, res, next) => {
    const token = bearerToken(req.headers.authorization);
    if (!token) throw new Unauthorized("Falta el token de autenticación");

    res.locals.user = verifyToken(token);
    next();
};

// Las imágenes del mapa las pide el navegador directo (un <img>), sin poder
// mandar el header Authorization: el token viaja en `?token=`. Sólo para
// rutas de sólo lectura y bajo riesgo como las capas del mapa.
export const authFromQuery: RequestHandler = (req, res, next) => {
    const token = typeof req.query.token === "string" ? req.query.token : undefined;
    if (!token) throw new Unauthorized("Falta el token de autenticación");

    res.locals.user = verifyToken(token);
    next();
};

// Va después de `auth`: el camionero, el transporte y el silo ven cosas
// distintas, y una ruta de uno no tiene que responderle a los otros.
export const requireRole =
    (...roles: UserRole[]): RequestHandler =>
    (_req, res, next) => {
        if (!roles.includes(res.locals.user.role)) {
            throw new Forbidden("Tu cuenta no tiene acceso a esta sección");
        }
        next();
    };
