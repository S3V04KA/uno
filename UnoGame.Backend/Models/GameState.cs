namespace UnoGame.Backend.Models;

public class GameState
{
    public GameRoom Game { get; set; } = new();
    public Player Client { get; set; } = new();
    public List<Player> Clients { get; set; } = new(); // Simplified player list for UI
}