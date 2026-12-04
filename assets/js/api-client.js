import { CONFIG, ALIASES } from './config.js';

// Normalización de nombres de comandos
export const normalize = s =>
    String(s)
        .trim()
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[ -]+/g, '_');

const int = x => Number.isSafeInteger(x) && x > 0;

// Validación del catálogo real
export function validateCatalog(data, vehicle) {
    if (!Array.isArray(data)) {
        throw Error('Catálogo no es una lista');
    }

    const ids = new Set();
    const codes = new Set();
    const names = new Set();

    for (const c of data) {
        if (
            !c ||
            !int(c.id_comando) ||
            c.id_vehiculo !== vehicle ||
            !Number.isSafeInteger(c.codigo) ||
            c.codigo < 0 ||
            typeof c.nombre !== 'string' ||
            !c.nombre.trim() ||
            typeof c.activo !== 'boolean' ||
            ids.has(c.id_comando) ||
            codes.has(c.codigo) ||
            names.has(normalize(c.nombre))
        ) {
            throw Error('Catálogo inválido o duplicado');
        }

        ids.add(c.id_comando);
        codes.add(c.codigo);
        names.add(normalize(c.nombre));
    }

    return data;
}

// Asociación de gestos con comandos reales
export function resolveCommand(catalog, command) {
    const aliases = ALIASES[command] ?? [];

    const matches = catalog.filter(
        c => c.activo && aliases.includes(normalize(c.nombre))
    );

    return matches.length === 1 ? matches[0] : null;
}

// Validación de URL segura
export function secureUrl(value, protocol) {
    const u = new URL(value);

    if (
        u.protocol !== protocol ||
        u.username ||
        u.password ||
        u.search ||
        u.hash
    ) {
        throw Error(
            'URL segura sin credenciales, consulta ni fragmento requerida'
        );
    }

    return u;
}

// Cliente principal de la API
export class ApiClient {

    constructor({
        base = CONFIG.api,
        vehicle = CONFIG.vehicle,
        token = '',
        fetcher = globalThis.fetch.bind(globalThis)
    } = {}) {

        this.base = secureUrl(base, 'https:')
            .href.replace(/\/$/, '');

        if (!int(vehicle)) {
            throw Error('Vehículo inválido');
        }

        this.vehicle = vehicle;
        this.token = token;

        // CORRECCIÓN: evita Illegal invocation
        this.fetcher = (...args) => fetcher(...args);
    }

    // Solicitudes HTTP centralizadas
    async request(
        path,
        {
            method = 'GET',
            body,
            auth = true,
            status = 200
        } = {}
    ) {

        if (auth && !this.token) {
            throw Error('JWT requerido');
        }

        const controller = new AbortController();

        const timer = setTimeout(
            () => controller.abort(),
            CONFIG.timeout
        );

        try {
            const headers = {
                Accept: 'application/json'
            };

            if (auth) {
                headers.Authorization = `Bearer ${this.token}`;
            }

            if (body !== undefined) {
                headers['Content-Type'] = 'application/json';
            }

            const res = await this.fetcher(
                this.base + path,
                {
                    method,
                    headers,
                    body: body === undefined
                        ? undefined
                        : JSON.stringify(body),
                    signal: controller.signal,
                    cache: 'no-store',
                    credentials: 'omit',
                    redirect: 'error'
                }
            );

            let data;

            try {
                data = await res.json();
            } catch {
                throw Error(
                    `HTTP ${res.status}: respuesta no JSON`
                );
            }

            if (res.status !== status) {
                throw Error(
                    `HTTP ${res.status}: ${
                        String(
                            data?.error?.mensaje ??
                            data?.detail ??
                            'Respuesta inesperada'
                        ).slice(0, 250)
                    }`
                );
            }

            return data;

        } catch (e) {

            if (e.name === 'AbortError') {
                throw Error(
                    'Timeout HTTP; resultado no confirmado'
                );
            }

            throw e;

        } finally {
            clearTimeout(timer);
        }
    }

    // Diagnóstico público de API y RDS
    async health() {

        const data = await this.request('/health', {
            auth: false
        });

        if (
            data?.estado !== 'ok' ||
            data.base_datos !== 'conectada'
        ) {
            throw Error(
                'Diagnóstico no coincide con el contrato'
            );
        }

        return data;
    }

    // Catálogo original protegido
    async catalog() {

        const data = await this.request(
            `/vehiculos/${this.vehicle}/comandos`
        );

        return validateCatalog(data, this.vehicle);
    }

    // Autenticación original para integración futura
    async login(email, password) {

        const d = await this.request('/auth/login', {
            method: 'POST',
            auth: false,
            body: {
                email,
                password
            }
        });

        if (
            typeof d?.access_token !== 'string' ||
            !d.access_token ||
            !d.usuario?.roles?.some(
                r => r === 'user' || r === 'admin'
            )
        ) {
            throw Error('Sesión sin perfil de control');
        }

        this.token = d.access_token;

        return d.usuario;
    }

    // Movimiento real: bloqueado por defecto
    async movement(
        catalog,
        command,
        policy = () => false
    ) {

        if (!policy()) {
            throw Error(
                'Escritura remota bloqueada en laboratorio'
            );
        }

        const c = resolveCommand(
            validateCatalog(catalog, this.vehicle),
            command
        );

        if (!c) {
            throw Error(
                'Comando no disponible o ambiguo'
            );
        }

        const d = await this.request(
            `/vehiculos/${this.vehicle}/movimientos`,
            {
                method: 'POST',
                status: 201,
                body: {
                    id_comando: c.id_comando,
                    origen: CONFIG.origin
                }
            }
        );

        if (
            d?.id_vehiculo !== this.vehicle ||
            d.id_comando !== c.id_comando ||
            d.codigo !== c.codigo ||
            normalize(d.comando) !== normalize(c.nombre) ||
            d.origen !== CONFIG.origin ||
            typeof d.fecha_hora !== 'string' ||
            d.estado?.id_vehiculo !== this.vehicle ||
            !Number.isSafeInteger(d.clientes_notificados) ||
            d.clientes_notificados < 0
        ) {
            throw Error(
                'HTTP 201 con respuesta inválida: resultado no confirmado'
            );
        }

        return d;
    }
}