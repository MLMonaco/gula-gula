"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  disponible: boolean;
  ingredientes: string[];
  observacion?: string;
}

interface Ingrediente {
  id: number;
  nombre: string;
  tipo: "critico" | "aderezo";
  disponible: boolean;
}

export default function MenuGulaGula() {
  const [menuProductos, setMenuProductos] = useState<Producto[]>([]);
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [carrito, setCarrito] = useState<Producto[]>([]);
  const [nombreCliente, setNombreCliente] = useState("");
  const [telefonoCliente, setTelefonoCliente] = useState("");
  const [tipoEntrega, setTipoEntrega] = useState("Retiro");
  const [direccion, setDireccion] = useState("");
  const [metodoPago, setMetodoPago] = useState("Transferencia");
  const [categoriaActiva, setCategoriaActiva] = useState("Todas");
  const [aliasCopiado, setAliasCopiado] = useState(false);
  const [pedidoActivo, setPedidoActivo] = useState<any>(null);
  const [enviando, setEnviando] = useState(false);

  const ALIAS_LOCAL = "david.delgado88";
  const COSTO_ENVIO = 2000;

  useEffect(() => {
    const cargarDatos = async () => {
      const { data: prods } = await supabase
        .from("productos")
        .select("*")
        .eq("disponible", true)
        .order("id", { ascending: true });

      const { data: ings } = await supabase.from("ingredientes").select("*");

      if (prods) setMenuProductos(prods);
      if (ings) setIngredientes(ings);
    };

    cargarDatos();
  }, []);

  const verificarStockProducto = (prod: Producto) => {
    const listaIngs = prod.ingredientes || [];
    const faltantesCriticos = listaIngs.filter((nombreIng) =>
      ingredientes.some(
        (i) => i.nombre === nombreIng && i.tipo === "critico" && !i.disponible
      )
    );
    const faltantesAderezos = listaIngs.filter((nombreIng) =>
      ingredientes.some(
        (i) => i.nombre === nombreIng && i.tipo === "aderezo" && !i.disponible
      )
    );
    return {
      bloqueado: faltantesCriticos.length > 0,
      faltantesCriticos,
      faltantesAderezos,
    };
  };

  const copiarAlias = () => {
    navigator.clipboard.writeText(ALIAS_LOCAL);
    setAliasCopiado(true);
    setTimeout(() => setAliasCopiado(false), 2500);
  };

  const agregarAlCarrito = (producto: Producto) => {
    setCarrito([...carrito, { ...producto, observacion: "" }]);
  };

  const actualizarObservacion = (index: number, texto: string) => {
    const nuevoCarrito = [...carrito];
    nuevoCarrito[index].observacion = texto.toUpperCase();
    setCarrito(nuevoCarrito);
  };

  const eliminarDelCarrito = (index: number) => {
    setCarrito(carrito.filter((_, i) => i !== index));
  };

  const vaciarCarrito = () => setCarrito([]);

  const calcularSubtotal = () =>
    carrito.reduce((acumulador, item) => acumulador + Number(item.precio), 0);

  const calcularTotal = () =>
    calcularSubtotal() + (tipoEntrega === "Envio" ? COSTO_ENVIO : 0);

  const confirmarPedidoAutomatico = async () => {
    if (carrito.length === 0) return;
    if (tipoEntrega === "Envio" && !direccion.trim()) {
      alert("Por favor ingresá la dirección de envío.");
      return;
    }

    setEnviando(true);

    const textoEntregaFinal =
      tipoEntrega === "Envio"
        ? `Envío a ${direccion} `
        : "Retiro en el local";

    const { data, error } = await supabase
      .from("pedidos")
      .insert([
        {
          cliente_nombre: nombreCliente || "Sin nombre",
          telefono: telefonoCliente,
          direccion: textoEntregaFinal,
          metodo_pago: metodoPago,
          items: carrito,
          total: calcularTotal(),
          estado: "Pendiente",
        },
      ])
      .select()
      .single();

    setEnviando(false);

    if (error) {
      alert("Error al enviar el pedido: " + error.message);
      return;
    }

    setPedidoActivo(data);
    setCarrito([]);

    supabase
      .channel(`seguimiento-${data.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pedidos",
          filter: `id=eq.${data.id}`,
        },
        (payload) => setPedidoActivo(payload.new)
      )
      .subscribe();
  };
  const categoriasDisponibles = [
    "Todas",
    ...Array.from(new Set(menuProductos.map((p) => p.categoria))),
  ];

  return (
    <div className="min-h-screen bg-black relative overflow-x-hidden flex justify-center py-8 px-4">
            {/* FOTOS FLOTANTES IZQUIERDA */}
      <div aria-hidden="true" className="block pointer-events-none select-none z-0">
        <img
          src="/fondo4.jpeg"
          alt=""
          className="fixed -top-2 -left-4 w-36 h-36 lg:w-70 lg:h-70 max-w-none object-contain -rotate-12 mix-blend-lighten opacity-70 lg:opacity-100"
        />
        <img
          src="/fondo3.jpeg"
          alt=""
          className="fixed -bottom-1 -left-4 w-40 h-40 lg:w-88 lg:h-88 max-w-none object-contain -rotate-6 mix-blend-lighten opacity-70 lg:opacity-100"
        />
              {/* FOTOS FLOTANTES IZQUIERDA */}
      <div aria-hidden="true" className="block pointer-events-none select-none z-20 lg:z-0">
        <img
          src="/fondo4.jpeg"
          alt=""
          className="fixed -top-3 -left-8 lg:-top-2 lg:-left-6 w-44 h-44 lg:w-70 lg:h-70 max-w-none object-contain -rotate-12 mix-blend-lighten"
        />
        <img
          src="/fondo3.jpeg"
          alt=""
          className="fixed -bottom-4 -left-8 lg:-bottom-1 lg:-left-4 w-48 h-48 lg:w-88 lg:h-88 max-w-none object-contain -rotate-6 mix-blend-lighten"
        />
      </div>

      {/* FOTOS FLOTANTES DERECHA */}
      <div aria-hidden="true" className="block pointer-events-none select-none z-20 lg:z-0">
        <img
          src="/fondo2.jpeg"
          alt=""
          className="fixed -top-3 -right-8 lg:-top-2 lg:-right-4 w-44 h-44 lg:w-80 lg:h-80 max-w-none object-contain rotate-12 mix-blend-lighten"
        />
        <img
          src="/fondo1.jpeg"
          alt=""
          className="fixed -bottom-6 -right-8 lg:-bottom-6 lg:-right-4 w-48 h-48 lg:w-84 lg:h-84 max-w-none object-contain rotate-6 mix-blend-lighten"
        />
           {/* Foto duplicada solo en celular (mitad derecha) */}
        <img
          src="/fondo4.jpeg"
          alt=""
          className="lg:hidden fixed top-1/2 -right-6 w-36 h-36 max-w-none object-contain -rotate-12 mix-blend-lighten"
        />

      </div>

      </div>

      {/* FOTOS FLOTANTES DERECHA */}
      <div aria-hidden="true" className="block pointer-events-none select-none z-0">
        <img
          src="/fondo2.jpeg"
          alt=""
          className="fixed -top-2 -right-4 w-36 h-36 lg:w-80 lg:h-80 max-w-none object-contain rotate-12 mix-blend-lighten opacity-70 lg:opacity-100"
        />
        <img
          src="/fondo1.jpeg"
          alt=""
          className="fixed -bottom-4 -right-4 w-40 h-40 lg:w-84 lg:h-84 max-w-none object-contain rotate-6 mix-blend-lighten opacity-70 lg:opacity-100"
        />
        
      </div>


      <main className="relative z-10 w-[82%] sm:w-full max-w-3xl bg-zinc-950 text-white rounded-3xl border-2 border-amber-500/50 shadow-2xl shadow-black p-4 md:p-8 pb-28">
        <header className="border-b border-zinc-800 pb-6 mb-6 flex flex-col items-center text-center">
          <img
            src="/logo.jpeg"
            alt="Logo Gula Gula"
            className="w-48 h-48 object-contain rounded-full border-4 border-amber-500 shadow-xl mb-4 bg-black"
          />
          <h1 className="text-4xl font-extrabold text-amber-500 tracking-wide">
            GULA GULA
          </h1>
          <p className="text-zinc-400 text-base mt-1">
            Armá tu pedido online y envialo directo a cocina
          </p>
        </header>

        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {categoriasDisponibles.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoriaActiva(cat)}
              className={`px-4 py-2 rounded-full text-sm font-bold transition cursor-pointer ${
                categoriaActiva === cat
                  ? "bg-amber-500 text-zinc-950 shadow-lg"
                  : "bg-zinc-900 text-zinc-300 border border-zinc-700 hover:border-amber-500/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {menuProductos
            .filter((p) => categoriaActiva === "Todas" || p.categoria === categoriaActiva)
            .map((producto) => {
              const { bloqueado, faltantesCriticos, faltantesAderezos } =
                verificarStockProducto(producto);

              return (
                <div
                  key={producto.id}
                  className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border transition ${
                    bloqueado
                      ? "bg-zinc-900/40 border-red-900/50 opacity-60"
                      : "bg-zinc-900/90 border-zinc-800 hover:border-amber-500/50"
                  }`}
                >
                  <div>
                    <span className="text-xs uppercase font-semibold text-amber-400">
                      {producto.categoria}
                    </span>
                    <h2 className="text-xl font-bold">{producto.nombre}</h2>
                    <p className="text-zinc-400 text-sm mt-1">
                      {producto.descripcion}
                    </p>

                    {bloqueado && (
                      <p className="mt-2 text-xs font-extrabold text-red-400 bg-red-950/60 border border-red-800 rounded-lg px-2.5 py-1.5">
                        🚫 Sin stock ({faltantesCriticos.join(", ")})
                      </p>
                    )}

                    {!bloqueado && faltantesAderezos.length > 0 && (
                      <p className="mt-2 text-xs font-bold text-amber-300 bg-amber-950/50 border border-amber-700/60 rounded-lg px-2.5 py-1.5">
                        ⚠️ Sin {faltantesAderezos.join(", ")} — pedí cambio de salsa en observaciones
                      </p>
                    )}
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-zinc-800/60">
                    <p className="text-emerald-400 font-bold text-lg">
                      ${Number(producto.precio).toLocaleString("es-AR")}
                    </p>

                    <button
                      onClick={() => agregarAlCarrito(producto)}
                      disabled={bloqueado}
                      className={`font-bold px-4 py-2 rounded-xl transition ${
                        bloqueado
                          ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                          : "bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer"
                      }`}
                    >
                      {bloqueado ? "Agotado" : "+ Agregar"}
                    </button>
                  </div>
                </div>
              );
            })}
        </section>
        {carrito.length > 0 && (
          <section className="mt-8 bg-zinc-900 border-2 border-amber-500/60 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <h3 className="font-bold text-xl text-amber-400">
                Tu Pedido ({carrito.length} ítems)
              </h3>
              <button
                onClick={vaciarCarrito}
                className="text-xs text-red-400 hover:underline cursor-pointer"
              >
                Vaciar carrito
              </button>
            </div>

            <ul className="space-y-3 text-sm text-zinc-300">
              {carrito.map((item, index) => (
                <li
                  key={index}
                  className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">{item.nombre}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-emerald-400 font-semibold">
                        ${Number(item.precio).toLocaleString("es-AR")}
                      </span>
                      <button
                        type="button"
                        onClick={() => eliminarDelCarrito(index)}
                        className="text-red-400 hover:text-red-300 text-xs font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="¿Quitar o cambiar algo? (ej: SIN CEBOLLA, CAMBIAR BARBACOA)"
                    value={item.observacion || ""}
                    onChange={(e) => actualizarObservacion(index, e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-500 rounded-lg px-3 py-1.5 text-xs text-amber-300 placeholder:text-zinc-500"
                  />
                </li>
              ))}
            </ul>

            <div className="space-y-3 pt-2 border-t border-zinc-800">
              <input
                type="text"
                placeholder="Tu nombre"
                value={nombreCliente}
                onChange={(e) => setNombreCliente(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm"
              />
              <input
                type="tel"
                placeholder="Tu WhatsApp (ej: 2914123456) para avisarte cuando esté listo"
                value={telefonoCliente}
                onChange={(e) => setTelefonoCliente(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTipoEntrega("Retiro")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    tipoEntrega === "Retiro"
                      ? "bg-amber-500 text-zinc-950 border-amber-500"
                      : "bg-zinc-950 text-zinc-300 border-zinc-700"
                  }`}
                >
                  Retiro en local (Gratis)
                </button>
                <button
                  type="button"
                  onClick={() => setTipoEntrega("Envio")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    tipoEntrega === "Envio"
                      ? "bg-amber-500 text-zinc-950 border-amber-500"
                      : "bg-zinc-950 text-zinc-300 border-zinc-700"
                  }`}
                >
                  Envío (+${COSTO_ENVIO.toLocaleString("es-AR")})
                </button>
              </div>

              {tipoEntrega === "Envio" && (
                <input
                  type="text"
                  placeholder="Dirección exacta de envío"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full bg-zinc-950 border border-amber-500/60 rounded-xl p-3 text-sm"
                />
              )}

              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm"
              >
                <option value="Transferencia">Pago con Transferencia</option>
                <option value="Efectivo">Pago en Efectivo</option>
              </select>

              {metodoPago === "Transferencia" && (
                <div className="bg-zinc-950 border border-amber-500/40 rounded-xl p-3 flex justify-between items-center gap-2">
                  <div className="text-xs">
                    <span className="text-zinc-400 block">Alias para transferir:</span>
                    <span className="text-amber-400 font-bold text-sm">{ALIAS_LOCAL}</span>
                  </div>
                  <button
                    type="button"
                    onClick={copiarAlias}
                    className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs px-3 py-2 rounded-lg transition cursor-pointer"
                  >
                    {aliasCopiado ? "¡Copiado!" : "Copiar Alias"}
                  </button>
                </div>
              )}
            </div>

            <div className="pt-2 space-y-1 text-sm text-zinc-400">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${calcularSubtotal().toLocaleString("es-AR")}</span>
              </div>
              {tipoEntrega === "Envio" && (
                <div className="flex justify-between text-amber-400">
                  <span>Costo de envío:</span>
                  <span>+${COSTO_ENVIO.toLocaleString("es-AR")}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-2xl font-extrabold text-white pt-1">
                <span>Total:</span>
                <span className="text-emerald-400">
                  ${calcularTotal().toLocaleString("es-AR")}
                </span>
              </div>
            </div>

            <button
              onClick={confirmarPedidoAutomatico}
              disabled={enviando}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold py-3.5 rounded-xl text-center transition cursor-pointer"
            >
              {enviando ? "Enviando pedido a cocina..." : "Confirmar Pedido"}
            </button>
          </section>
        )}

        {pedidoActivo && (
          <section className="mt-8 bg-zinc-900 border-2 border-emerald-500 rounded-2xl p-6 space-y-4">
            <div className="text-center border-b border-zinc-800 pb-4">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase mb-2 bg-amber-500/20 text-amber-400 border border-amber-500/40">
                Estado actual: {pedidoActivo.estado}
              </span>
              <h3 className="text-2xl font-extrabold text-emerald-400">
                ¡Pedido recibido!
              </h3>
             
            </div>

            <div className="text-sm text-zinc-300 space-y-1">
              <p><strong>Cliente:</strong> {pedidoActivo.cliente_nombre}</p>
              <p><strong>Entrega:</strong> {pedidoActivo.direccion}</p>
              <p><strong>Pago:</strong> {pedidoActivo.metodo_pago}</p>
            </div>

            <ul className="border-t border-b border-zinc-800 py-3 space-y-2 text-sm">
              {pedidoActivo.items.map((item: any, idx: number) => (
                <li key={idx}>
                  <div className="flex justify-between">
                    <span>• {item.nombre}</span>
                    <span>${item.precio.toLocaleString("es-AR")}</span>
                  </div>
                  {item.observacion && (
                    <span className="block text-xs font-extrabold text-amber-400 ml-3">
                      ⚠️ {item.observacion}
                    </span>
                  )}
                   {pedidoActivo.direccion.startsWith("Envío a ") && (
             <li className="flex justify-between text-amber-400 mt-3 pt-2 border-t border-zinc-800">
               <span>• Envío a domicilio</span>
               <span>+${COSTO_ENVIO.toLocaleString("es-AR")}</span>
             </li>
           )}
                </li>
              ))}
            </ul>

            <div className="flex justify-between font-extrabold text-lg">
              <span>Total:</span>
              <span className="text-emerald-400">
                ${Number(pedidoActivo.total).toLocaleString("es-AR")}
              </span>
            </div>

            <button
              onClick={() => setPedidoActivo(null)}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-xs font-bold py-2.5 rounded-xl text-zinc-200 cursor-pointer"
            >
              Hacer otro pedido
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
