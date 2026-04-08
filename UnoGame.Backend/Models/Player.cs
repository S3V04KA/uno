namespace UnoGame.Backend.Models;

public class Player
{
    public string Name { get; set; } = string.Empty;
    public int? Code { get; set; }
    public bool Ready { get; set; }
    public Card? TakeOrLeave { get; set; }
    public bool Turn { get; set; }
    public string ConnectionId { get; set; } = string.Empty;
    public List<Card> Hand { get; set; } = new();
    public int HandCount { get; set; }
    public bool Disconnected { get; set; } = false;
    public DateTime? LastActivity { get; set; }
}