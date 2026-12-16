using System.Collections.Concurrent;
using Microsoft.Extensions.Options;

namespace ControlProcesos.Asistente;

/// <summary>Cuántas veces llamó cada cuenta al modelo en la última hora, para que nadie gaste el cupo de todos. Vive en memoria.</summary>
public class LimiteAsistente(IOptions<OpcionesAsistente> config, TimeProvider reloj)
{
    private readonly ConcurrentDictionary<int, Queue<DateTimeOffset>> llamadas = new();

    /// <summary>Cuenta la llamada si cabe; si no, dice en cuántos minutos se libera un cupo.</summary>
    public bool Permitir(int cuenta, out int minutos)
    {
        var ahora = reloj.GetUtcNow();
        var cola = llamadas.GetOrAdd(cuenta, _ => new Queue<DateTimeOffset>());
        lock (cola)
        {
            while (cola.Count > 0 && cola.Peek() <= ahora.AddHours(-1)) cola.Dequeue();
            if (cola.Count >= config.Value.PorHora)
            {
                minutos = Math.Max(1, (int)Math.Ceiling((cola.Peek().AddHours(1) - ahora).TotalMinutes));
                return false;
            }
            cola.Enqueue(ahora);
            minutos = 0;
            return true;
        }
    }
}
