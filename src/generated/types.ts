/** @spec s-pnwehzrzuhuem8y */
export interface Room {
  /**
   * The number on the room's door, which identifies it.
   */
  number: number;
  /**
   * What a booking of it costs, in cents.
   */
  price: number;
}

/** @spec s-sypqtqmjnaadg9g */
export interface Booking {
  /**
   * The room let.
   */
  room: number;
  /**
   * The instant the rooms made the booking.
   */
  madeAt: string;
  /**
   * The regular the room is let to.
   */
  regular: string;
}

/** @spec s-f3kv8352za6w2un */
export interface Supply {
  /**
   * The supply's name, which identifies it.
   */
  name: string;
  /**
   * What one of it costs at the bar, in cents.
   */
  price: number;
  /**
   * How many of it the saloon holds.
   */
  inStock: number;
}

/** @spec s-vugzkbduqu86uhr */
export interface OrderLine {
  /**
   * The supply asked for.
   */
  supply: string;
  /**
   * How many of the supply the order asks for.
   */
  quantity: number;
}

/** @spec s-6zwzkthktpq6c3c */
export interface Tab {
  /**
   * The name of the regular the tab is kept for, which identifies the tab.
   */
  regular: string;
  /**
   * The most the regular may owe on the tab, in cents.
   */
  limit: number;
}

/** @spec s-2896rux5emnnwpy */
export interface JournalEntry {
  /**
   * The regular whose tab accepted it.
   */
  regular: string;
  /**
   * Whether the entry adds to the debt or takes off it.
   */
  entryKind: "charge" | "repayment";
  /**
   * How much the entry adds to the debt or takes off it, in cents.
   */
  amount: number;
  /**
   * When the tabs accepted it.
   */
  acceptedAt: string;
}

/** @spec s-ehcz87hd3ygcjtp */
export interface Charge {
  /**
   * The regular who comes to owe it.
   */
  regular: string;
  /**
   * How much the regular comes to owe, in cents.
   */
  amount: number;
}

/** @spec s-gj3c6xu7mtvmgfm */
export interface Repayment {
  /**
   * The regular who pays.
   */
  regular: string;
  /**
   * How much the regular pays back, in cents.
   */
  amount: number;
}

/** @spec s-6dg6rvnzg7xmcm9 */
export interface Order {
  /**
   * The regular whose tab the order goes on.
   */
  regular: string;
  /**
   * What the order asks for, one supply on each line.
   *
   * @minItems 1
   */
  lines: [OrderLine, ...OrderLine[]];
}
