namespace UnoGame.Backend.Models;

public class GameEvent
{
    public int CardId { get; set; }
    public string? OwnerPrev { get; set; }
    public string? OwnerNew { get; set; }
}

public class GameRoom
{
    public string RoomName { get; set; } = string.Empty;
    public List<Player> Players { get; set; } = new();
    public List<Card> Cards { get; set; } = new();
    public List<GameEvent> Events { get; set; } = new();
    public bool Ready { get; set; }
    public string? Winner { get; set; }
    public int CurrentTurnIndex { get; set; }
    public bool ReverseDirection { get; set; } = false;
    public string? CurrentColor { get; set; }
    public int? DrawPenalty { get; set; }
}