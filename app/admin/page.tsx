"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { supabase } from "../supabase";

interface Pedido {
  id: number;
  created_at: string;
  cliente_nombre: string;
  telefono?: string;
  direccion: string;
  metodo_pago: string;
  items: { nombre: string; precio: number; observacion?: string }[];
  total: number;
  estado: string;
}

interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  disponible: boolean;
  ingredientes: string[];
}

interface Ingrediente {
  id: number;
  nombre: string;
  tipo: "critico" | "aderezo";
  disponible: boolean;
}
 

export default function PanelCocina() {
   const [autorizado, setAutorizado] = useState(false);
  const [claveIngresada, setClaveIngresada] = useState("");
  const CLAVE_ADMIN = "gulagula2026"; // <-- Cambiala por la contraseña que quieran
  const [pestana, setPestana] = useState<"pedidos" | "carta" | "caja" | "compras">("pedidos");
  const [faltantesCompra, setFaltantesCompra] = useState<Record<string, boolean>>({});
  const [cantidadesCompra, setCantidadesCompra] = useState<Record<string, string>>({});
  const [extrasCompra, setExtrasCompra] = useState("");
  const [listaCopiada, setListaCopiada] = useState(false);

  const [mesSeleccionado, setMesSeleccionado] = useState<string | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);

  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevaCategoria, setNuevaCategoria] = useState("Hamburguesas");
  const [nuevaDescripcion, setNuevaDescripcion] = useState("");
  const [nuevoPrecio, setNuevoPrecio] = useState("");
  const [nuevosIngredientes, setNuevosIngredientes] = useState("");
  const [nuevoIngNombre, setNuevoIngNombre] = useState("");
  const [nuevoIngTipo, setNuevoIngTipo] = useState<"critico" | "aderezo">("aderezo");


  useEffect(() => {
    cargarPedidos();
    cargarProductos();
    cargarIngredientes();

    const canal = supabase
      .channel("pedidos-en-vivo")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pedidos" },
        () => cargarPedidos()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  const cargarPedidos = async () => {
    const { data } = await supabase
      .from("pedidos")
      .select("*")
      .order("id", { ascending: false });
    if (data) setPedidos(data);
  };

  const cargarProductos = async () => {
    const { data } = await supabase
      .from("productos")
      .select("*")
      .order("id", { ascending: true });
    if (data) setProductos(data);
  };

  const cargarIngredientes = async () => {
    const { data } = await supabase
      .from("ingredientes")
      .select("*")
      .order("id", { ascending: true });
    if (data) setIngredientes(data);
  };

  const abrirWhatsApp = (telefono: string, mensaje: string) => {
    const limpio = telefono.replace(/\D/g, "");
    const telFinal = limpio.startsWith("54") ? limpio : "549" + limpio;
    const barra = String.fromCharCode(47);
    const params = new URLSearchParams();
    params.append("phone", telFinal);
    params.append("text", mensaje);
    const url =
      "https:" + barra + barra + "api." + "whatsapp.com" + barra + "send?" + params.toString();
    window.open(url, "_blank");
  };

  const marcarCocinando = async (pedido: Pedido) => {
    await supabase.from("pedidos").update({ estado: "En preparación" }).eq("id", pedido.id);
    setPedidos((prev) =>
      prev.map((p) => (p.id === pedido.id ? { ...p, estado: "En preparación" } : p))
    );

    if (pedido.telefono) {
           let detalle = pedido.items
        .map(
          (i) =>
            `• ${i.nombre} ($${Number(i.precio).toLocaleString("es-AR")})` +
            (i.observacion ? ` [⚠️ ${i.observacion.toUpperCase()}]` : "")
        )
        .join("\n");

      if (pedido.direccion.startsWith("Envío a ")) {
        detalle += `\n• Envío a domicilio ($2.000)`;
      }


      const ticket =
        `¡Hola ${pedido.cliente_nombre}! 👨‍🍳 Tu Pedido de *Gula Gula* ya está *EN PREPARACIÓN*.\n\n` +
        `*Detalle:*\n${detalle}\n\n` +
        `*Entrega:* ${pedido.direccion}\n` +
        `*Pago:* ${pedido.metodo_pago}\n` +
        `*TOTAL: $${Number(pedido.total).toLocaleString("es-AR")}*`;

      abrirWhatsApp(pedido.telefono, ticket);
    }
  };

  const marcarListo = async (pedido: Pedido) => {
    await supabase.from("pedidos").update({ estado: "Listo" }).eq("id", pedido.id);
    setPedidos((prev) =>
      prev.map((p) => (p.id === pedido.id ? { ...p, estado: "Listo" } : p))
    );

    if (pedido.telefono) {
      const esRetiro = pedido.direccion === "Retiro en el local";
      const aviso = esRetiro
        ? ` 🍔 Tu Pedido de *Gula Gula* ya está *LISTO PARA RETIRAR* por el local.`
        : ` 🛵 Tu Pedido de *Gula Gula* ya está *LISTO Y EN CAMINO*.`;

      abrirWhatsApp(pedido.telefono, aviso);
    }
  };

  const actualizarPrecio = async (id: number, nuevoValor: number) => {
    await supabase.from("productos").update({ precio: nuevoValor }).eq("id", id);
    setProductos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, precio: nuevoValor } : p))
    );
  };

  const eliminarProducto = async (id: number, nombre: string) => {
    if (!confirm(`¿Seguro que querés eliminar "${nombre}" de la carta?`)) return;
    await supabase.from("productos").delete().eq("id", id);
    setProductos((prev) => prev.filter((p) => p.id !== id));
  };

  const toggleIngrediente = async (id: number, actual: boolean) => {
    await supabase.from("ingredientes").update({ disponible: !actual }).eq("id", id);
    setIngredientes((prev) =>
      prev.map((i) => (i.id === id ? { ...i, disponible: !actual } : i))
    );
  };

    const eliminarIngrediente = async (id: number, nombre: string) => {
    if (!confirm(`¿Eliminar el ingrediente "${nombre}"?`)) return;
    await supabase.from("ingredientes").delete().eq("id", id);
    setIngredientes((prev) => prev.filter((i) => i.id !== id));
  };


    const agregarIngrediente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoIngNombre.trim()) return;

    const { data, error } = await supabase
      .from("ingredientes")
      .insert([{ nombre: nuevoIngNombre.trim(), tipo: nuevoIngTipo, disponible: true }])
      .select()
      .single();

    if (!error && data) {
      setIngredientes([...ingredientes, data]);
      setNuevoIngNombre("");
    }
  };

  const agregarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre || !nuevoPrecio) return;

    const listaIngs = nuevosIngredientes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { data, error } = await supabase
      .from("productos")
      .insert([
        {
          nombre: nuevoNombre,
          categoria: nuevaCategoria,
          descripcion: nuevaDescripcion,
          precio: Number(nuevoPrecio),
          disponible: true,
          ingredientes: listaIngs,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      setProductos([...productos, data]);
      setNuevoNombre("");
      setNuevaDescripcion("");
      setNuevoPrecio("");
      setNuevosIngredientes("");
    }
  };
    // Filtrar solo los pedidos de HOY para la pantalla de cocina
  const hoyTexto = new Date().toLocaleDateString("es-AR");
  const pedidosDeHoy = pedidos.filter(
    (p) => new Date(p.created_at).toLocaleDateString("es-AR") === hoyTexto
  );

  // Agrupar todo el historial por Mes y luego por Día
  const resumenPorMes = pedidos.reduce((acc: any, pedido) => {
    const fecha = new Date(pedido.created_at);
    const claveMes = fecha.toLocaleDateString("es-AR", {
      month: "long",
      year: "numeric",
    });
    const claveDia = fecha.toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    if (!acc[claveMes]) {
      acc[claveMes] = {
        totalMes: 0,
        efectivoMes: 0,
        transferenciaMes: 0,
        cantidadMes: 0,
        dias: {},
      };
    }

    if (!acc[claveMes].dias[claveDia]) {
      acc[claveMes].dias[claveDia] = {
        totalDia: 0,
        efectivoDia: 0,
        transferenciaDia: 0,
        cantidadDia: 0,
      };
    }

    const monto = Number(pedido.total);
    const esEfectivo = pedido.metodo_pago === "Efectivo";

    acc[claveMes].totalMes += monto;
    acc[claveMes].cantidadMes += 1;
    if (esEfectivo) acc[claveMes].efectivoMes += monto;
    else acc[claveMes].transferenciaMes += monto;

    acc[claveMes].dias[claveDia].totalDia += monto;
    acc[claveMes].dias[claveDia].cantidadDia += 1;
    if (esEfectivo) acc[claveMes].dias[claveDia].efectivoDia += monto;
    else acc[claveMes].dias[claveDia].transferenciaDia += monto;

    return acc;
  }, {});

    const abrirChecklistCompras = () => {
    const inicial: Record<string, boolean> = {};
    ingredientes.forEach((ing) => {
      if (!ing.disponible) inicial[ing.nombre] = true;
    });
    setFaltantesCompra(inicial);
    setPestana("compras");
  };

  const generarTextoCompras = () => {
    const seleccionados = ingredientes
      .filter((ing) => faltantesCompra[ing.nombre])
      .map((ing) => {
        const cant = cantidadesCompra[ing.nombre];
        return `• ${ing.nombre}${cant ? ` (${cant})` : ""}`;
      });

    if (extrasCompra.trim()) {
      extrasCompra
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((extra) => seleccionados.push(`• ${extra}`));
    }

    const hoy = new Date().toLocaleDateString("es-AR");
    return (
      `🛒 *LISTA DE COMPRAS - GULA GULA (${hoy})*\n\n` +
      (seleccionados.length > 0
        ? seleccionados.join("\n")
        : "No se marcaron faltantes.")
    );
  };

  const copiarListaCompras = () => {
    navigator.clipboard.writeText(generarTextoCompras());
    setListaCopiada(true);
    setTimeout(() => setListaCopiada(false), 2500);
  };

    const enviarComprasWhatsApp = () => {
    const telefonoAdmin = "5492923432024";
    const texto = generarTextoCompras();
    const barra = String.fromCharCode(47);
    const params = new URLSearchParams();
    params.append("phone", telefonoAdmin);
    params.append("text", texto);
    const url = "https:" + barra + barra + "api." + "whatsapp.com" + barra + "send?" + params.toString();
    window.open(url, "_blank");
  };

  if (!autorizado) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (claveIngresada === CLAVE_ADMIN) setAutorizado(true);
            else alert("Contraseña incorrecta");
          }}
          className="bg-zinc-900 border-2 border-amber-500/50 rounded-3xl p-8 w-full max-w-sm space-y-4 text-center"
        >
          <h1 className="text-2xl font-extrabold text-amber-500">
            ACCESO COCINA
          </h1>
          <p className="text-zinc-400 text-xs">
            Ingresá la clave de administrador de Gula Gula
          </p>
          <input
            type="password"
            placeholder="Contraseña"
            value={claveIngresada}
            onChange={(e) => setClaveIngresada(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-center"
          />
          <button
            type="submit"
            className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold py-3 rounded-xl text-sm cursor-pointer"
          >
            Entrar al Panel
          </button>
        </form>
      </main>
    );
  }


  return (
    <main className="min-h-screen bg-zinc-950 text-white p-6 max-w-5xl mx-auto">
      <header className="flex flex-wrap justify-between items-center gap-4 border-b border-zinc-800 pb-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-amber-500">
            PANEL ADMIN - GULA GULA
          </h1>
          <p className="text-zinc-400 text-sm">
            Control de cocina, precios y stock en vivo
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setPestana("pedidos")}
            className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              pestana === "pedidos"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-900 text-zinc-300 border border-zinc-700"
            }`}
          >
            Pedidos de Hoy ({pedidosDeHoy.length})
          </button>
          <button
            onClick={() => setPestana("carta")}
            className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              pestana === "carta"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-900 text-zinc-300 border border-zinc-700"
            }`}
          >
            Carta, Precios y Stock
          </button>
          <button
            onClick={() => setPestana("caja")}
            className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              pestana === "caja"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-900 text-zinc-300 border border-zinc-700"
            }`}
          >
            Historial / Caja
          </button>

                    <button
            onClick={abrirChecklistCompras}
            className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              pestana === "compras"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-900 text-zinc-300 border border-zinc-700"
            }`}
          >
            Lista de Compras
          </button>


        </div>
      </header>

      {pestana === "pedidos" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pedidosDeHoy.map((pedido) => (
            <div
              key={pedido.id}
              className={`rounded-2xl p-5 border-2 flex flex-col justify-between space-y-4 ${
                pedido.estado === "Pendiente"
                  ? "bg-zinc-900 border-amber-500"
                  : pedido.estado === "En preparación"
                  ? "bg-zinc-900 border-blue-500"
                  : "bg-zinc-900/50 border-zinc-800 opacity-70"
              }`}
            >
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xl font-extrabold text-amber-400">
                    Pedido #{pedido.id}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-zinc-800">
                    {pedido.estado}
                  </span>
                </div>

                <p className="text-sm font-bold text-white">
                  Cliente: {pedido.cliente_nombre}
                </p>
                {pedido.telefono && (
                  <p className="text-xs text-amber-400 font-semibold">
                    Tel: {pedido.telefono}
                  </p>
                )}
                <p className="text-xs text-zinc-400">
                  Entrega: {pedido.direccion}
                </p>
                <p className="text-xs text-zinc-400 mb-3">
                  Pago: {pedido.metodo_pago}
                </p>

                <ul className="border-t border-zinc-800 pt-2 space-y-2 text-sm">
                  {pedido.items.map((item, idx) => (
                    <li key={idx}>
                      <div className="flex justify-between font-semibold">
                        <span>• {item.nombre}</span>
                        <span className="text-zinc-400">
                          ${Number(item.precio).toLocaleString("es-AR")}
                        </span>
                      </div>
                      {item.observacion && (
                        <div className="mt-1 bg-red-600 text-white font-black text-sm uppercase px-2.5 py-1.5 rounded-lg tracking-wide shadow">
                          ⚠️ {item.observacion.toUpperCase()}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-zinc-800 pt-3 space-y-3">
                <div className="flex justify-between font-extrabold text-lg">
                  <span>Total:</span>
                  <span className="text-emerald-400">
                    ${Number(pedido.total).toLocaleString("es-AR")}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => marcarCocinando(pedido)}
                    className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold py-2.5 rounded-lg cursor-pointer"
                  >
                    Cocinando
                  </button>
                  <button
                    onClick={() => marcarListo(pedido)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold py-2.5 rounded-lg cursor-pointer"
                  >
                    Listo
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {pestana === "carta" && (
        <div className="space-y-8">
          <section className="bg-zinc-900 border border-red-500/40 rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-amber-400">
              Control de Ingredientes (Apagar si se terminó)
            </h2>
            <p className="text-xs text-zinc-400">
              Los ingredientes <strong>críticos</strong> bloquean el plato completo. Los <strong>aderezos</strong> avisan al cliente para pedir cambio.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
                            {ingredientes.map((ing) => (
                <div
                  key={ing.id}
                  className={`flex items-center rounded-xl text-xs font-extrabold border transition overflow-hidden ${
                    ing.disponible
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                      : ing.tipo === "critico"
                      ? "bg-red-600 text-white border-red-400"
                      : "bg-amber-500 text-zinc-950 border-amber-300"
                  }`}
                >
                  <button
                    onClick={() => toggleIngrediente(ing.id, ing.disponible)}
                    className="px-3 py-2 cursor-pointer"
                  >
                    {ing.nombre} ({ing.disponible ? "OK" : "SIN STOCK"})
                  </button>
                  <button
                    onClick={() => eliminarIngrediente(ing.id, ing.nombre)}
                    title="Eliminar ingrediente"
                    className="px-2 py-2 border-l border-current/20 hover:bg-black/30 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}

            </div>
                        <form onSubmit={agregarIngrediente} className="flex flex-wrap gap-2 pt-3 border-t border-zinc-800">
              <input
                type="text"
                placeholder="Nuevo ingrediente (ej: Tomate, Roquefort)"
                value={nuevoIngNombre}
                onChange={(e) => setNuevoIngNombre(e.target.value)}
                className="flex-1 min-w-48 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs"
              />
              <select
                value={nuevoIngTipo}
                onChange={(e) => setNuevoIngTipo(e.target.value as "critico" | "aderezo")}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs"
              >
                <option value="aderezo">Aderezo / Opcional (avisa cambio)</option>
                <option value="critico">Crítico (bloquea plato)</option>
              </select>
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer"
              >
                + Agregar
              </button>
            </form>

          </section>

          <form
            onSubmit={agregarProducto}
            className="bg-zinc-900 border border-amber-500/40 rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-lg font-bold text-amber-400">
              + Agregar nuevo producto a la carta
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Nombre (ej: Doble Cheddar)"
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm"
                required
              />
              <select
                value={nuevaCategoria}
                onChange={(e) => setNuevaCategoria(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm"
              >
                <option value="Hamburguesas">Hamburguesas</option>
                <option value="Papas fritas">Papas fritas</option>
                <option value="Milanesas">Milanesas</option>
                <option value="Bebidas">Bebidas</option>
                <option value="Adicionales">Adicionales</option>
                <option value="Combos">Combos</option>
              </select>
              <input
                type="number"
                placeholder="Precio (ej: 14500)"
                value={nuevoPrecio}
                onChange={(e) => setNuevoPrecio(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm"
                required
              />
            </div>
            <input
              type="text"
              placeholder="Descripción e ingredientes..."
              value={nuevaDescripcion}
              onChange={(e) => setNuevaDescripcion(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Ingredientes clave separados por coma (ej: Medallón de carne, Pan de papa, Cheddar)"
              value={nuevosIngredientes}
              onChange={(e) => setNuevosIngredientes(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold px-5 py-2.5 rounded-xl text-sm cursor-pointer"
            >
              Guardar producto nuevo
            </button>
          </form>

          <div className="space-y-3">
            {productos.map((prod) => (
              <div
                key={prod.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <span className="text-xs uppercase font-bold text-amber-400">
                    {prod.categoria}
                  </span>
                  <h3 className="text-lg font-bold">{prod.nombre}</h3>
                  <p className="text-xs text-zinc-400">{prod.descripcion}</p>
                </div>
                                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5">
                    <span className="text-emerald-400 font-bold">$</span>
                    <input
                      type="number"
                      defaultValue={prod.precio}
                      onBlur={(e) => actualizarPrecio(prod.id, Number(e.target.value))}
                      className="w-24 bg-transparent text-white font-bold text-sm focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={() => eliminarProducto(prod.id, prod.nombre)}
                    className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-600/40 text-xs font-extrabold px-3 py-2 rounded-xl transition cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}
            {pestana === "caja" && (
        <div className="space-y-6">
          <h2 className="text-xl font-extrabold text-amber-400">
            Resumen Mensual y Diario
          </h2>

          {Object.entries(resumenPorMes).map(([mes, datosMes]: [string, any]) => (
            <div
              key={mes}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4"
            >
              {/* Tarjeta resumen del Mes (clicable) */}
              <div
                onClick={() =>
                  setMesSeleccionado(mesSeleccionado === mes ? null : mes)
                }
                className="flex flex-wrap justify-between items-center gap-4 cursor-pointer"
              >
                <div>
                  <h3 className="text-2xl font-extrabold capitalize text-white">
                    {mes}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {datosMes.cantidadMes} pedidos en total • Tocá para ver días
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400 block text-xs">Efectivo</span>
                    <span className="font-bold text-white">
                      ${datosMes.efectivoMes.toLocaleString("es-AR")}
                    </span>
                  </div>
                  <div className="bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800">
                    <span className="text-zinc-400 block text-xs">Transferencia</span>
                    <span className="font-bold text-white">
                      ${datosMes.transferenciaMes.toLocaleString("es-AR")}
                    </span>
                  </div>
                  <div className="bg-emerald-950/60 px-4 py-2 rounded-xl border border-emerald-500/40">
                    <span className="text-emerald-300 block text-xs">Total Mes</span>
                    <span className="font-extrabold text-emerald-400 text-base">
                      ${datosMes.totalMes.toLocaleString("es-AR")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Desglose por Días al abrir el mes */}
              {mesSeleccionado === mes && (
                <div className="border-t border-zinc-800 pt-4 space-y-2">
                  {Object.entries(datosMes.dias).map(
                    ([dia, datosDia]: [string, any]) => (
                      <div
                        key={dia}
                        className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-3.5 flex flex-wrap justify-between items-center gap-3 text-sm"
                      >
                        <div>
                          <span className="font-bold text-amber-400">{dia}</span>
                          <span className="text-zinc-400 text-xs ml-3">
                            ({datosDia.cantidadDia} pedidos)
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-4 text-xs">
                          <span>
                            Efectivo:{" "}
                            <strong className="text-white">
                              ${datosDia.efectivoDia.toLocaleString("es-AR")}
                            </strong>
                          </span>
                          <span>
                            Transferencia:{" "}
                            <strong className="text-white">
                              ${datosDia.transferenciaDia.toLocaleString("es-AR")}
                            </strong>
                          </span>
                          <span className="text-emerald-400 font-extrabold">
                            Total día: ${datosDia.totalDia.toLocaleString("es-AR")}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pestana === "compras" && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-amber-500/40 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-amber-400">
                Cierre del Día: Checklist de Reposición
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Los ingredientes apagados como SIN STOCK ya vienen tildados automáticamente. Marcá qué más falta reponer:
              </p>
            </div>

            <div className="space-y-2">
              {ingredientes.map((ing) => {
                const marcado = !!faltantesCompra[ing.nombre];
                return (
                  <div
                    key={ing.id}
                    className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border transition ${
                      marcado
                        ? "bg-amber-500/10 border-amber-500/50"
                        : "bg-zinc-950 border-zinc-800"
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={marcado}
                        onChange={(e) =>
                          setFaltantesCompra({
                            ...faltantesCompra,
                            [ing.nombre]: e.target.checked,
                          })
                        }
                        className="w-5 h-5 accent-amber-500 cursor-pointer"
                      />
                      <span className="font-bold text-sm text-white">
                        {ing.nombre}
                      </span>
                      {!ing.disponible && (
                        <span className="text-[10px] font-extrabold bg-red-600 text-white px-2 py-0.5 rounded-full">
                          SIN STOCK HOY
                        </span>
                      )}
                    </label>

                    {marcado && (
                      <input
                        type="text"
                        placeholder="Cantidad (ej: 4 paquetes, 5 kg)"
                        value={cantidadesCompra[ing.nombre] || ""}
                        onChange={(e) =>
                          setCantidadesCompra({
                            ...cantidadesCompra,
                            [ing.nombre]: e.target.value,
                          })
                        }
                        className="w-48 bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-amber-300"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <label className="block text-xs text-zinc-400 mb-1">
                Otros ítems fuera de carta (separados por coma):
              </label>
              <input
                type="text"
                placeholder="Ej: Servilletas, Bolsas kraft, Papel aluminio, Detergente"
                value={extrasCompra}
                onChange={(e) => setExtrasCompra(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={copiarListaCompras}
                className="bg-zinc-800 hover:bg-zinc-700 text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer"
              >
                {listaCopiada ? "¡Lista copiada!" : "Copiar Nota de Compra"}
              </button>
              <button
                type="button"
                onClick={enviarComprasWhatsApp}
                className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold py-3 rounded-xl text-sm cursor-pointer"
              >
                Mandar Lista por WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}


    </main>
  );
}


