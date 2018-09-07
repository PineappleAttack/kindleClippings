import { Component, OnInit, Input } from '@angular/core';
import { Book } from '../models/book';
import { bookListMock } from '../models/book-mock';

@Component({
  selector: 'app-book-overview',
  templateUrl: './book-overview.component.html',
  styleUrls: ['./book-overview.component.css']
})
export class BookOverviewComponent implements OnInit {

  public books: Book[];

  constructor() {
    this.books =  bookListMock;
  }

  ngOnInit() {
  }

}
